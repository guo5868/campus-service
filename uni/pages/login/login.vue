<template>
  <view class="page">
    <view class="head">
      <text class="title">{{ isRegister ? '注册账号' : '登录校园服务站' }}</text>
      <text class="muted">使用学号登录，可发布失物信息与报名活动</text>
    </view>

    <view class="card">
      <view class="field">
        <text class="label">学号</text>
        <input v-model="form.student_no" class="input" placeholder="例如 20240101" maxlength="20" />
      </view>
      <view v-if="isRegister" class="field">
        <text class="label">姓名</text>
        <input v-model="form.name" class="input" placeholder="真实姓名" maxlength="20" />
      </view>
      <view class="field">
        <text class="label">密码</text>
        <input v-model="form.password" class="input" password placeholder="至少 6 位" />
      </view>
      <view v-if="isRegister" class="field">
        <text class="label">学院</text>
        <input v-model="form.college" class="input" placeholder="例如 数字媒体技术2401" />
      </view>
      <view v-if="isRegister" class="field">
        <text class="label">手机号</text>
        <input v-model="form.phone" class="input" type="number" placeholder="用于联系，可不填" maxlength="11" />
      </view>
    </view>

    <button class="btn-primary submit" :loading="loading" @click="handleSubmit">
      {{ isRegister ? '注册并登录' : '登录' }}
    </button>

    <view class="switch muted" @click="isRegister = !isRegister">
      {{ isRegister ? '已有账号？去登录' : '没有账号？立即注册' }}
    </view>

    <view class="demo muted">
      演示账号：20240101 / 123456（学生）<br />
      管理员请在 PC 管理端登录 admin / 123456
    </view>
  </view>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { post } from '@/utils/request'

const isRegister = ref(false)
const loading = ref(false)
const form = reactive({
  student_no: '20240101',
  name: '',
  password: '123456',
  college: '',
  phone: ''
})

async function handleSubmit() {
  if (!form.student_no || !form.password) {
    uni.showToast({ title: '请填写学号和密码', icon: 'none' })
    return
  }
  if (isRegister.value && (!form.name || form.name.length < 2)) {
    uni.showToast({ title: '请填写真实姓名', icon: 'none' })
    return
  }

  loading.value = true
  try {
    const url = isRegister.value ? '/auth/register' : '/auth/login'
    const payload = isRegister.value
      ? { ...form }
      : { student_no: form.student_no, password: form.password }

    const { data } = await post(url, payload)
    uni.setStorageSync('token', data.token)
    uni.setStorageSync('userInfo', data.user)
    uni.showToast({ title: isRegister.value ? '注册成功' : '登录成功', icon: 'success' })
    setTimeout(() => uni.navigateBack(), 600)
  } catch (e) { /* 拦截器已提示 */ } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.page {
  padding-top: 60rpx;
}

.head {
  padding: 0 40rpx 30rpx;
  display: flex;
  flex-direction: column;
  gap: 12rpx;
}

.title {
  font-size: 42rpx;
  font-weight: 700;
}

.field {
  display: flex;
  align-items: center;
  padding: 24rpx 0;
  border-bottom: 1rpx solid #f2f5f8;
}

.field:last-child {
  border-bottom: none;
}

.label {
  width: 130rpx;
  font-size: 26rpx;
  color: #8a97a8;
}

.input {
  flex: 1;
  font-size: 28rpx;
}

.submit {
  margin: 40rpx 24rpx 0;
  height: 90rpx;
  line-height: 90rpx;
  border: none;
}

.switch {
  text-align: center;
  margin-top: 26rpx;
  color: #2f7d6b;
}

.demo {
  text-align: center;
  margin: 60rpx 40rpx 0;
  line-height: 1.8;
  font-size: 20rpx;
}
</style>