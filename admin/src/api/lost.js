import request from '@/utils/request'

/** 失物招领列表 @param {{page:number, limit:number, type?:string, category?:string, status?:string, keyword?:string}} params */
export const getLostItems = (params) => request.get('/lost-items', { params })

/** 失物详情 */
export const getLostItem = (id) => request.get(`/lost-items/${id}`)

/** 新增失物信息 @param {object} data */
export const addLostItem = (data) => request.post('/lost-items', data)

/** 修改失物信息 */
export const updateLostItem = (id, data) => request.put(`/lost-items/${id}`, data)

/** 修改状态 open / closed */
export const changeLostStatus = (id, status) => request.patch(`/lost-items/${id}/status`, { status })

/** 删除 */
export const deleteLostItem = (id) => request.delete(`/lost-items/${id}`)