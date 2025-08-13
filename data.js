// 数据模型
const data = {
    currentUser: {
        id: 3,
        name: "张明",
        level: 2,
        avatar: "https://picsum.photos/id/1005/40/40"
    },
    users: [
        { id: 1, name: "李总", level: 1, avatar: "https://picsum.photos/id/1012/32/32" },
        { id: 2, name: "王总", level: 1, avatar: "https://picsum.photos/id/1025/32/32" },
        { id: 3, name: "张明", level: 2, avatar: "https://picsum.photos/id/1005/32/32" },
        { id: 4, name: "赵经理", level: 2, avatar: "https://picsum.photos/id/1027/32/32" },
        { id: 5, name: "刘员工", level: 3, avatar: "https://picsum.photos/id/1074/32/32" },
        { id: 6, name: "陈员工", level: 3, avatar: "https://picsum.photos/id/1062/32/32" },
        { id: 7, name: "杨员工", level: 3, avatar: "https://picsum.photos/id/1066/32/32" }
    ],
    bookings: [
        {
            id: 1,
            userId: 3,
            date: "2023-06-12",
            startTime: "09:00",
            endTime: "10:00",
            title: "项目评审会议",
            participants: [3, 5, 6],
            status: "booked"
        },
        {
            id: 2,
            userId: 3,
            date: "2023-06-13",
            startTime: "14:30",
            endTime: "15:30",
            title: "客户沟通",
            participants: [3, 4],
            status: "booked"
        },
        {
            id: 3,
            userId: 3,
            date: "2023-06-15",
            startTime: "10:00",
            endTime: "11:30",
            title: "团队周会",
            participants: [3, 5, 6, 7],
            status: "booked"
        }
    ],
    userSettings: {
        // 每个用户的时间设置，以用户ID为键
        1: {
            workingHours: {
                mondayToFriday: { start: "08:30", end: "17:30" },
                saturday: { start: "09:00", end: "12:00" },
                sunday: { isOpen: false }
            },
            exceptions: [
                { date: "2023-06-20", isAllDay: true, reason: "公司年会" },
                { date: "2023-06-25", startTime: "14:00", endTime: "16:00", reason: "董事会" }
            ],
            permissions: {
                allowSameLevel: false,  // L1级别默认不允许同级预约
                allowLowerLevel: true,
                requireApproval: true
            }
        },
        3: {  // 当前用户（张明）的设置
            workingHours: {
                mondayToFriday: { start: "09:00", end: "18:00" },
                saturday: { start: "10:00", end: "15:00" },
                sunday: { isOpen: false }
            },
            exceptions: [
                { date: "2023-06-15", isAllDay: true, reason: "个人事假" },
                { date: "2023-06-18", startTime: "14:00", endTime: "17:00", reason: "部门会议" }
            ],
            permissions: {
                allowSameLevel: true,
                allowLowerLevel: true,
                requireApproval: false
            }
        },
        5: {
            workingHours: {
                mondayToFriday: { start: "09:30", end: "18:30" },
                saturday: { isOpen: false },
                sunday: { isOpen: false }
            },
            exceptions: [],
            permissions: {
                allowSameLevel: true,
                allowLowerLevel: false,  // L3级别默认不允许下级预约（实际没有更低级别）
                requireApproval: true
            }
        }
        // 可以根据需要添加其他用户的默认设置
    },
    currentViewUser: 3,
    currentWeek: getCurrentWeekDates()
};
    