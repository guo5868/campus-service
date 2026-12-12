import request from '@/utils/request'

/** 课表查询 @param {{class_name:string, week?:number}} params */
export const getCourses = (params) => request.get('/courses', { params })

/** 班级列表（下拉用） */
export const getClasses = () => request.get('/courses/classes')

/** 新增课程 */
export const addCourse = (data) => request.post('/courses', data)

/** 修改课程 */
export const updateCourse = (id, data) => request.put(`/courses/${id}`, data)

/** 删除课程 */
export const deleteCourse = (id) => request.delete(`/courses/${id}`)

/** 数据概览 */
export const getOverview = () => request.get('/stats/overview')

/** 用户列表 */
export const getUsers = (params) => request.get('/users', { params })

/** 启用/禁用账号 */
export const changeUserStatus = (id, status) => request.patch(`/users/${id}/status`, { status })

/** 通知列表 */
export const getNotices = () => request.get('/notices')

/** 发布通知 */
export const addNotice = (data) => request.post('/notices', data)