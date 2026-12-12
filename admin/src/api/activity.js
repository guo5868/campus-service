import request from '@/utils/request'

/** 活动列表 */
export const getActivities = (params) => request.get('/activities', { params })

/** 活动详情 */
export const getActivity = (id) => request.get(`/activities/${id}`)

/** 新建活动 */
export const addActivity = (data) => request.post('/activities', data)

/** 修改活动 */
export const updateActivity = (id, data) => request.put(`/activities/${id}`, data)

/** 删除活动 */
export const deleteActivity = (id) => request.delete(`/activities/${id}`)

/** 某活动的报名名单 */
export const getActivitySignups = (id) => request.get(`/activities/${id}/signups`)