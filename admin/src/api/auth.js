import request from '@/utils/request'

/** 登录 @param {{student_no:string, password:string}} data */
export const loginApi = (data) => request.post('/auth/login', data)

/** 当前登录用户 */
export const meApi = () => request.get('/auth/me')

/** 修改密码 */
export const changePasswordApi = (data) => request.put('/auth/password', data)