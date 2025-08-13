// 工具函数：获取当前周的日期（周一至周日）
function getCurrentWeekDates() {
    const today = new Date();
    const day = today.getDay() || 7; // 转换为周一为1，周日为7
    const monday = new Date(today);
    monday.setDate(today.getDate() - (day - 1));
    
    const weekDates = [];
    for (let i = 0; i < 7; i++) {
        const date = new Date(monday);
        date.setDate(monday.getDate() + i);
        weekDates.push(date);
    }
    
    return weekDates;
}



// 获取结束时间（当前时间加30分钟）
function getEndTime(startTime) {
    const [hour, minute] = startTime.split(':').map(Number);
    let newHour = hour;
    let newMinute = minute + 30;
    
    if (newMinute >= 60) {
        newMinute -= 60;
        newHour += 1;
    }
    
    return `${newHour.toString().padStart(2, '0')}:${newMinute.toString().padStart(2, '0')}`;
}

// 检查时间段是否冲突
function checkTimeConflict(date, startTime, endTime, excludeBookingId = null) {
  return data.bookings.some(booking => {
    // 排除当前编辑的预约（用于修改场景）
    if (booking.id === excludeBookingId) return false;
    
    // 日期不同则不冲突
    if (booking.date !== date) return false;
    
    // 时间重叠检测
    return !(
      booking.endTime <= startTime || 
      booking.startTime >= endTime
    );
  });
}

// 检查当前用户是否有权限查看目标用户的时间
function hasPermissionToView(currentUserLevel, targetUserLevel) {
  // 上级可以查看所有下级，同级可以互看，下级不能查看上级
  return currentUserLevel <= targetUserLevel;
}

// 检查当前用户是否有权限预约目标用户的时间
function hasPermissionToBook(currentUserLevel, targetUserLevel) {
  // 上级可以预约下级，同级可以互约，下级不能预约上级
  return currentUserLevel <= targetUserLevel;
}

