// 检查指定日期和时间是否在用户的工作时间内
function isWithinWorkingHours(userId, date, time) {
    const settings = data.userSettings[userId];
    if (!settings) return true; // 没有设置时默认全部时间可用
    
    const dateObj = new Date(date);
    const day = dateObj.getDay(); // 0=周日, 6=周六
    const workingHours = settings.workingHours;
    
    // 检查是否是例外时间
    const isException = checkIfException(settings, date, time);
    if (isException) return false;
    
    // 检查对应日期的工作时间设置
    if (day === 0) { // 周日
        return workingHours.sunday.isOpen && 
               time >= workingHours.sunday.start && 
               time < workingHours.sunday.end;
    } else if (day === 6) { // 周六
        return workingHours.saturday.isOpen && 
               time >= workingHours.saturday.start && 
               time < workingHours.saturday.end;
    } else { // 周一至周五
        return time >= workingHours.mondayToFriday.start && 
               time < workingHours.mondayToFriday.end;
    }
}

// 添加例外时间检查函数
function checkIfException(settings, date, time) {
    // 检查该日期是否在例外列表中
    return settings.exceptions.some(exception => {
        // 日期不匹配则不是例外
        if (exception.date !== date) return false;
        
        // 全天例外
        if (exception.isAllDay) {
            return true;
        } 
        // 特定时间段例外
        else if (exception.startTime && exception.endTime) {
            return time >= exception.startTime && time < exception.endTime;
        }
        
        return false;
    });
};

// 初始化时从localStorage加载数据
function loadDataFromStorage() {
  const savedBookings = localStorage.getItem('timeBookings');
  const savedSettings = localStorage.getItem('userSettings');
  
  if (savedBookings) {
    data.bookings = JSON.parse(savedBookings);
  }
  if (savedSettings) {
    data.userSettings = JSON.parse(savedSettings);
  }
}

// 保存数据到localStorage
function saveDataToStorage() {
  localStorage.setItem('timeBookings', JSON.stringify(data.bookings));
  localStorage.setItem('userSettings', JSON.stringify(data.userSettings));
}

// 检查指定日期和时间是否有预约
function checkBooking(dateString, timeString) {
    return data.bookings.find(booking => {
        if (booking.userId !== data.currentViewUser || booking.date !== dateString) {
            return false;
        }
        
        const start = timeString;
        const end = getEndTime(timeString);
        
        return start >= booking.startTime && start < booking.endTime;
    });
}

// 生成时间网格
function generateTimeGrid() {
    const timeGrid = document.getElementById('time-grid');
    timeGrid.innerHTML = '';
    // 改为flex布局，横向排列星期列
    timeGrid.className = 'grid grid-cols-7 w-full';
    
    const targetUser = data.users.find(user => user.id === data.currentViewUser);
    if (!targetUser) return;
    
    const weekDays = data.currentWeek;
    const weekdays = ['周一', '周二', '周三', '周四', '周五', '周六', '周日']; // 星期标题
    
    // 先循环星期（每天一列）
    weekDays.forEach((date, dayIndex) => {
        // 1. 创建当前星期的列容器（纵向排列该天的所有时间点）
        const dayColumn = document.createElement('div');
        dayColumn.className = 'flex flex-col border-r border-gray-200 flex-1';
        dayColumn.dataset.day = dayIndex;
        
        // 2. 添加星期标题行
        const dayHeader = document.createElement('div');
        dayHeader.className = 'p-3 text-center font-medium border-b border-gray-200 bg-gray-50';
        dayHeader.innerHTML = `
            <div>${weekdays[dayIndex]}</div>
            <div class="text-xs text-gray-500 mt-1">${date.getMonth()+1}/${date.getDate()}</div>
        `;
        dayColumn.appendChild(dayHeader);
        
        // 3. 循环该天的所有时间点（纵向排列）
        for (let hour = 8; hour < 20; hour++) {
            for (let minute = 0; minute < 60; minute += 30) {
                const timeString = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
                const dateString = `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}-${date.getDate().toString().padStart(2, '0')}`;
                
                // 创建时间-单元格行（左侧时间标签 + 右侧内容格）
                const timeRow = document.createElement('div');
                timeRow.className = 'flex border-b border-gray-200';
                
                // 时间标签（左侧）
                const timeLabel = document.createElement('div');
                timeLabel.className = 'w-16 p-2 text-center text-sm text-gray-500 border-r border-gray-200 bg-gray-50';
                timeLabel.textContent = timeString;
                timeRow.appendChild(timeLabel);
                
                // 时间单元格（右侧）
                const cell = document.createElement('div');
                cell.className = 'flex-1 time-grid-cell time-grid-cell-free p-1';
                cell.dataset.date = dateString;
                cell.dataset.time = timeString;
                
                // 检查预约
                const booking = checkBooking(dateString, timeString);
                if (booking) {
                    cell.classList.remove('time-grid-cell-free');
                    cell.classList.add('time-grid-cell-booked');
                    const bookingInfo = document.createElement('div');
                    bookingInfo.className = 'text-xs truncate text-primary';
                    bookingInfo.textContent = booking.title;
                    cell.appendChild(bookingInfo);
                }
                
                // 状态检查
                const isWorkingHour = isWithinWorkingHours(targetUser.id, dateString, timeString);
                const now = new Date();
                const cellDate = new Date(dateString);
                const [cellHour, cellMinute] = timeString.split(':').map(Number);
                cellDate.setHours(cellHour, cellMinute);
                const isPast = cellDate < now;
                const hasBookingPerm = hasPermissionToBook(data.currentUser.level, targetUser.level);
                
                if (isPast || !isWorkingHour || !hasBookingPerm) {
                    cell.classList.remove('time-grid-cell-free', 'time-grid-cell-booked');
                    cell.classList.add('time-grid-cell-unavailable');
                    cell.title = isPast ? '过去的时间不可预约' : 
                                !isWorkingHour ? '不在工作时间内' : '无预约权限';
                    cell.removeAttribute('data-date');
                    cell.removeAttribute('data-time');
                } else {
                    cell.addEventListener('click', openBookingModal);
                }
                
                timeRow.appendChild(cell);
                dayColumn.appendChild(timeRow);
            }
        }
        
        // 将当前星期的列添加到网格
        timeGrid.appendChild(dayColumn);
    });
}

// 打开预约弹窗
function openBookingModal(event) {
    const cell = event.currentTarget;
    const date = cell.dataset.date;
    const time = cell.dataset.time;
    
    if (!date || !time) return;
    
    const modal = document.getElementById('booking-modal');
    const bookingTimeEl = document.getElementById('booking-time');
    
    // 格式化显示日期
    const dateObj = new Date(date);
    const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
    const weekday = weekdays[dateObj.getDay()];
    const endTime = getEndTime(time);
    
    bookingTimeEl.textContent = `${weekday} ${time} - ${endTime}`;
    
    // 显示弹窗并添加动画
    modal.classList.remove('hidden');
    setTimeout(() => {
        modal.classList.add('opacity-100');
        modal.querySelector('div').classList.remove('scale-95');
        modal.querySelector('div').classList.add('scale-100');
    }, 10);
    
    // 存储当前预约的日期和时间
    modal.dataset.date = date;
    modal.dataset.time = time;
}

// 关闭预约弹窗
function closeBookingModal() {
    const modal = document.getElementById('booking-modal');
    if (!modal) return;
    
    // 添加关闭动画
    modal.classList.remove('opacity-100');
    modal.querySelector('div').classList.remove('scale-100');
    modal.querySelector('div').classList.add('scale-95');
    
    setTimeout(() => {
        modal.classList.add('hidden');
    }, 300);
}

// 打开时间设置面板
// function openSettingsPanel() {
//     const panel = document.getElementById('settings-panel');
//     if (!panel) return;
    
//     // 显示面板并添加动画
//     panel.classList.remove('hidden');
//     setTimeout(() => {
//         panel.classList.add('opacity-100');
//         panel.querySelector('div').classList.remove('translate-x-full');
//     }, 10);
// }

// 关闭时间设置面板
// function closeSettingsPanel() {
//     const panel = document.getElementById('settings-panel');
//     if (!panel) return;
    
//     // 添加关闭动画
//     panel.classList.remove('opacity-100');
//     panel.querySelector('div').classList.add('translate-x-full');
    
//     setTimeout(() => {
//         panel.classList.add('hidden');
//     }, 300);
// }

// 切换用户视图
function switchUserView(userId) {
    data.currentViewUser = userId;
    
    // 更新选中状态
    document.querySelectorAll('.user-item').forEach(item => {
        item.classList.remove('active', 'bg-primary/10');
    });
    document.querySelector(`.user-item[data-user-id="${userId}"]`).classList.add('active', 'bg-primary/10');
    
    // 更新页面标题
    const user = data.users.find(u => u.id === userId);
    if (user && document.querySelector('h2')) {
        document.querySelector('h2').textContent = `${user.name}的时间安排`;
    }
    
    // 重新生成时间网格
    generateTimeGrid();
}

// 切换到上一周
function goToPreviousWeek() {
    data.currentWeek = data.currentWeek.map(date => {
        const newDate = new Date(date);
        newDate.setDate(date.getDate() - 7);
        return newDate;
    });
    generateTimeGrid();
}

// 切换到下一周
function goToNextWeek() {
    data.currentWeek = data.currentWeek.map(date => {
        const newDate = new Date(date);
        newDate.setDate(date.getDate() + 7);
        return newDate;
    });
    generateTimeGrid();
}

// 切换到当前周
function goToCurrentWeek() {
    data.currentWeek = getCurrentWeekDates();
    generateTimeGrid();
}

// 初始化事件监听
function initEventListeners() {
    // 侧边栏切换
    const sidebarToggle = document.getElementById('sidebar-toggle');
    if (sidebarToggle) {
        sidebarToggle.addEventListener('click', () => {
            const sidebar = document.getElementById('sidebar');
            if (sidebar) {
                sidebar.classList.toggle('-translate-x-full');
            }
        });
    }
    
    // 用户菜单切换
    const userMenuBtn = document.getElementById('user-menu-btn');
    const userMenu = document.getElementById('user-menu');
    
    if (userMenuBtn && userMenu) {
        userMenuBtn.addEventListener('click', () => {
            userMenu.classList.toggle('hidden');
        });
        
        // 点击其他地方关闭用户菜单
        document.addEventListener('click', (event) => {
            if (!userMenuBtn.contains(event.target) && !userMenu.contains(event.target)) {
                userMenu.classList.add('hidden');
            }
        });
    }
    
    // 预约弹窗关闭按钮
    const closeModalBtn = document.getElementById('close-modal');
    const cancelBookingBtn = document.getElementById('cancel-booking');
    
    if (closeModalBtn) closeModalBtn.addEventListener('click', closeBookingModal);
    if (cancelBookingBtn) cancelBookingBtn.addEventListener('click', closeBookingModal);
    
    // 确认预约
    const confirmBookingBtn = document.getElementById('confirm-booking');
    if (confirmBookingBtn) {
        confirmBookingBtn.addEventListener('click', () => {
            const modal = document.getElementById('booking-modal');
            const date = modal.dataset.date;
            const startTime = modal.dataset.time;
            const endTime = getEndTime(startTime);
            
            if (checkTimeConflict(date, startTime, endTime)) {
                alert('该时间段已被预约，请选择其他时间！');
                return;
            }
            // 在实际应用中，这里会处理预约数据的保存
            alert('预约成功！');
            saveDataToStorage();
            closeBookingModal();
            generateTimeGrid(); // 重新生成时间网格以显示新预约
        });
    }
    
    // 时间设置面板
    const settingsBtn = document.getElementById('settings-btn');
    const closeSettingsBtn = document.getElementById('close-settings');
    const cancelSettingsBtn = document.getElementById('cancel-settings');
    const saveSettingsBtn = document.getElementById('save-settings');
    
    if (settingsBtn) settingsBtn.addEventListener('click', openSettingsPanel);
    if (closeSettingsBtn) closeSettingsBtn.addEventListener('click', closeSettingsPanel);
    if (cancelSettingsBtn) cancelSettingsBtn.addEventListener('click', closeSettingsPanel);
    
    if (saveSettingsBtn) {
        saveSettingsBtn.addEventListener('click', () => {
            const saveBtn = document.getElementById('save-settings');
            const originalText = saveBtn.innerHTML;
            
            // 显示加载中
            saveBtn.disabled = true;
            saveBtn.innerHTML = '<i class="fa fa-spinner fa-spin mr-1"></i>保存中...';
            
            // 模拟保存延迟
            setTimeout(() => {
                saveDataToStorage();
                // alert('设置已保存！');
                closeSettingsPanel();
                
                // 恢复按钮状态
                saveBtn.disabled = false;
                saveBtn.innerHTML = originalText;
            }, 500);
        });
    }
    
    // 点击其他地方关闭设置面板
    const settingsPanel = document.getElementById('settings-panel');
    if (settingsPanel) {
        settingsPanel.addEventListener('click', (event) => {
            if (event.target === settingsPanel) {
                closeSettingsPanel();
            }
        });
    }
    
    // 用户切换
    document.querySelectorAll('.user-item').forEach(item => {
        item.addEventListener('click', (event) => {
            event.preventDefault();
            const userId = parseInt(item.dataset.userId);
            switchUserView(userId);
            
            // 在移动设备上切换用户后关闭侧边栏
            if (window.innerWidth < 1024) {
                const sidebar = document.getElementById('sidebar');
                if (sidebar) sidebar.classList.add('-translate-x-full');
            }
        });
    });
    
    // 周切换
    const prevWeekBtn = document.getElementById('prev-week');
    const nextWeekBtn = document.getElementById('next-week');
    const currentWeekBtn = document.getElementById('current-week');
    
    if (prevWeekBtn) prevWeekBtn.addEventListener('click', goToPreviousWeek);
    if (nextWeekBtn) nextWeekBtn.addEventListener('click', goToNextWeek);
    if (currentWeekBtn) currentWeekBtn.addEventListener('click', goToCurrentWeek);
    
    // 点击其他地方关闭预约弹窗
    const bookingModal = document.getElementById('booking-modal');
    if (bookingModal) {
        bookingModal.addEventListener('click', (event) => {
            if (event.target === bookingModal) {
                closeBookingModal();
            }
        });
    }
}

// 初始化设置面板
function initSettingsPanel() {
    // 加载当前用户的设置
    const currentUserId = data.currentUser.id;
    const userSettings = data.userSettings[currentUserId] || {
        workingHours: {
            mondayToFriday: { start: "09:00", end: "18:00" },
            saturday: { start: "10:00", end: "15:00" },
            sunday: { isOpen: false }
        },
        exceptions: [],
        permissions: {
            allowSameLevel: true,
            allowLowerLevel: true,
            requireApproval: false
        }
    };
    
    // 渲染工作时间设置
    renderWorkingHours(userSettings.workingHours);
    
    // 渲染例外时间
    renderExceptions(userSettings.exceptions);
    
    // 渲染权限设置
    renderPermissions(userSettings.permissions);
    
    // 绑定事件监听
    bindSettingsEvents();
}

// 渲染工作时间设置
function renderWorkingHours(workingHours) {
    // 周一至周五
    document.getElementById('mon-fri-start').value = workingHours.mondayToFriday.start;
    document.getElementById('mon-fri-end').value = workingHours.mondayToFriday.end;
    
    // 周六
    document.getElementById('sat-start').value = workingHours.saturday.start || "10:00";
    document.getElementById('sat-end').value = workingHours.saturday.end || "15:00";
    
    // 周日（是否不开放）
    document.getElementById('sun-closed').checked = !workingHours.sunday.isOpen;
}

// 渲染例外时间
function renderExceptions(exceptions) {
    const container = document.getElementById('exceptions-container');
    // 确保能找到模板容器
    const templateContainer = container.querySelector('.exception-template');
    if (!templateContainer) {
        console.error('未找到例外时间模板容器，请检查HTML结构');
        return;
    }
    
    // 获取模板元素
    const templateItem = templateContainer.querySelector('.exception-item');
    if (!templateItem) {
        console.error('未找到.exception-item模板，请检查HTML结构');
        return;
    }
    
    // 清空现有例外（保留模板和添加按钮）
    const addButton = document.getElementById('add-exception');
    // 只删除动态生成的项（保留模板）
    container.querySelectorAll('.exception-item:not(.exception-template .exception-item)').forEach(item => {
        item.remove();
    });
    
    // 渲染每个例外
    exceptions.forEach((exception, index) => {
        // 克隆模板
        const clone = templateItem.cloneNode(true);
        
        // 设置例外信息
        let dateText = exception.date;
        if (exception.isAllDay) {
            dateText += ' 全天';
        } else {
            dateText += ` ${exception.startTime} - ${exception.endTime}`;
        }
        clone.querySelector('.exception-date').textContent = dateText;
        clone.querySelector('.exception-reason').textContent = exception.reason || '无原因';
        
        // 保存例外索引，用于删除
        clone.dataset.index = index;
        
        // 添加到容器（添加按钮之前）
        container.insertBefore(clone, addButton);
    });
}


// 渲染权限设置
function renderPermissions(permissions) {
    document.getElementById('allow-same-level').checked = permissions.allowSameLevel;
    document.getElementById('allow-lower-level').checked = permissions.allowLowerLevel;
    document.getElementById('require-approval').checked = permissions.requireApproval;
}

// 绑定设置面板事件
function bindSettingsEvents() {
    // 打开设置面板
    document.getElementById('settings-btn').addEventListener('click', openSettingsPanel);
    
    // 关闭设置面板
    document.getElementById('close-settings').addEventListener('click', closeSettingsPanel);
    document.getElementById('cancel-settings').addEventListener('click', closeSettingsPanel);
    
    // 点击面板外部关闭
    document.getElementById('settings-panel').addEventListener('click', (e) => {
        if (e.target === document.getElementById('settings-panel')) {
            closeSettingsPanel();
        }
    });
    
    // 添加例外时间
    document.getElementById('add-exception').addEventListener('click', addNewException);
    
    // 删除例外时间（使用事件委托）
    document.getElementById('exceptions-container').addEventListener('click', (e) => {
        if (e.target.closest('.delete-exception')) {
            const item = e.target.closest('.exception-item');
            const index = item.dataset.index;
            deleteException(index);
        }
    });
    
    // 保存设置
    document.getElementById('save-settings').addEventListener('click', saveSettings);

    const timeInputs = document.querySelectorAll('input[type="time"]');
    timeInputs.forEach(input => {
        // 输入时限制
        input.addEventListener('input', restrictTimeInput);
        // 失去焦点时确保格式正确
        input.addEventListener('blur', restrictTimeInput);
    });
}

// 限制时间输入只能是00或30分钟
function restrictTimeInput(e) {
    const input = e.target;
    const value = input.value;
    
    if (!value) return; // 空值不处理
    
    // 拆分小时和分钟
    const [hours, minutes] = value.split(':');
    
    // 检查分钟是否为00或30
    if (minutes !== '00' && minutes !== '30') {
        // 自动修正为最近的有效分钟数
        const minuteNum = parseInt(minutes, 10);
        const correctedMinute = minuteNum < 15 ? '00' : '30';
        
        // 保持小时部分不变，修正分钟部分
        input.value = `${hours}:${correctedMinute}`;
    }
}

// 打开设置面板
function openSettingsPanel() {
    const panel = document.getElementById('settings-panel');
    panel.classList.remove('hidden');
    // 触发过渡动画
    setTimeout(() => {
        panel.classList.remove('opacity-0');
        panel.querySelector('div').classList.remove('translate-x-full');
    }, 10);
}

// 关闭设置面板
function closeSettingsPanel() {
    const panel = document.getElementById('settings-panel');
    panel.classList.add('opacity-0');
    panel.querySelector('div').classList.add('translate-x-full');
    // 动画结束后隐藏
    setTimeout(() => {
        panel.classList.add('hidden');
    }, 300);
}

// 添加新例外时间（可自定义数据）
function addNewException() {
    const today = new Date();
    const defaultDate = `${today.getFullYear()}-${(today.getMonth()+1).toString().padStart(2, '0')}-${today.getDate().toString().padStart(2, '0')}`;
    
    // 通过交互获取自定义数据
    const dateInput = prompt("请输入日期（格式：YYYY-MM-DD）", defaultDate);
    if (!dateInput) return; // 用户取消
    
    // 验证日期格式
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateInput)) {
        alert("日期格式错误，请使用YYYY-MM-DD格式");
        return;
    }
    
    const isAllDay = confirm("是否为全天例外？\n（取消则为时间段例外）");
    let startTime, endTime;
    
    if (!isAllDay) {
        startTime = prompt("请输入开始时间（格式：HH:MM，只能是00或30分钟）", "14:00");
        if (!startTime) return;
        
        // 验证时间格式
        if (!/^\d{2}:(00|30)$/.test(startTime)) {
            alert("时间格式错误，分钟只能是00或30");
            return;
        }
        
        endTime = prompt("请输入结束时间（格式：HH:MM，只能是00或30分钟）", "16:00");
        if (!endTime) return;
        
        if (!/^\d{2}:(00|30)$/.test(endTime)) {
            alert("时间格式错误，分钟只能是00或30");
            return;
        }
        
        if (startTime >= endTime) {
            alert("结束时间必须晚于开始时间");
            return;
        }
    }
    
    const reason = prompt("请输入例外原因", "新增例外") || "新增例外";
    
    // 创建自定义例外对象
    const newException = {
        date: dateInput,
        isAllDay: isAllDay,
        startTime: isAllDay ? "" : startTime,
        endTime: isAllDay ? "" : endTime,
        reason: reason,
        // 额外添加的字段
        createdBy: data.currentUser.id,
        createdTime: new Date().toISOString()
    };
    
    // 添加到数据中
    const currentUserId = data.currentUser.id;
    if (!data.userSettings[currentUserId]) {
        data.userSettings[currentUserId] = { exceptions: [] };
    }
    data.userSettings[currentUserId].exceptions.push(newException);
    
    // 重新渲染
    renderExceptions(data.userSettings[currentUserId].exceptions);
}


// 删除例外时间
function deleteException(index) {
    const currentUserId = data.currentUser.id;
    if (data.userSettings[currentUserId]?.exceptions) {
        data.userSettings[currentUserId].exceptions.splice(index, 1);
        renderExceptions(data.userSettings[currentUserId].exceptions);
    }
}

// 保存设置
function saveSettings() {
    const currentUserId = data.currentUser.id;
    const userSettings = {
        workingHours: {
            mondayToFriday: {
                start: document.getElementById('mon-fri-start').value,
                end: document.getElementById('mon-fri-end').value
            },
            saturday: {
                start: document.getElementById('sat-start').value,
                end: document.getElementById('sat-end').value
            },
            sunday: {
                isOpen: !document.getElementById('sun-closed').checked
            }
        },
        exceptions: data.userSettings[currentUserId]?.exceptions || [],
        permissions: {
            allowSameLevel: document.getElementById('allow-same-level').checked,
            allowLowerLevel: document.getElementById('allow-lower-level').checked,
            requireApproval: document.getElementById('require-approval').checked
        }
    };
    
    // 更新数据
    data.userSettings[currentUserId] = userSettings;
    
    // 保存到本地存储
    saveDataToStorage();
    
    // 刷新时间网格
    generateTimeGrid();
    
    // 提示并关闭面板
    // alert('设置已保存');
    // closeSettingsPanel();
}

// 初始化应用
function initApp() {
    loadDataFromStorage();
    generateTimeGrid();
    initEventListeners();
    initSettingsPanel();
}
    