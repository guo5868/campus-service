<template>
  <view class="page">
    <view class="profile">
      <view class="avatar">{{ initial }}</view>
      <view class="info">
        <text class="name">{{ user.name || '未登录' }}</text>
        <text class="sub">{{ user.student_no ? `${user.student_no} · ${user.college || '未填写学院'}` : '登录后可发布信息、报名活动' }}</text>
      </view>
      <view v-if="!isLogin" class="login-btn" @click="goLogin">登录</view>
    </view>

    <view class="card menu">
      <view class="menu-item" @click="go('/pages/lost/publish')">
        <text class="menu-ico">📝</text>
        <text class="menu-text">我发布的信息</text>
        <text class="arrow">›</text>
      </view>
      <view class="menu-item" @click="go('/pages/activity/mine')">
        <text class="menu-ico">🎟</text>
        <text class="menu-text">我的报名</text>
        <text class="arrow">›</text>
      </view>
      <view class="menu-item" @click="go('/pages/course/course')">
        <text class="menu-ico">📅</text>
        <text class="menu-text">我的课表</text>
        <text class="arrow">›</text>
      </view>
    </view>

    <view class="card menu">
      <view class="menu-item" @click="showAbout">
        <text class="menu-ico">ℹ️</text>
        <text class="menu-text">关于本应用与素材声明</text>
        <text class="arrow">›</text>
      </view>
      <view class="menu-item" @click="showAi">
        <text class="menu-ico">🤖</text>
        <text class="menu-text">AI 生成内容说明</text>
        <text class="arrow">›</text>
      </view>
    </view>

    <button v-if="isLogin" class="logout" @click="logout">退出登录</button>

    <view class="foot muted">
      校园服务站 v1.0.0 · 网页前端技术综合大作业<br />
      图片、配音素材由 AIGC 生成，仅用于课程学习
    </view>
  </view>
</template>

<script setup>
import { computed, ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'

const user = ref({})
const isLogin = ref(false)

const initial = computed(() => (user.value.name || '游').slice(0, 1))

onShow(() => {
  const token = uni.getStorageSync('token')
  isLogin.value = !!token
  user.value = uni.getStorageSync('userInfo') || {}
})

function goLogin() {
  uni.navigateTo({ url: '/pages/login/login' })
}

function go(url) {
  if (!isLogin.value) {
    goLogin()
    return
  }
  uni.navigateTo({ url })
}

function showAbout() {
  uni.showModal({
    title: '关于本应用',
    content: '校园服务站用于校园失物招领、活动报名与课表查询。界面图片、活动封面与语音播报均由 AIGC 工具生成，已在页面标注「AI 生成」，提示词记录见项目 docs/prompts.md。',
    showCancel: false
  })
}

function showAi() {
  uni.showModal({
    title: 'AI 生成内容说明',
    content: '本应用中的横幅、活动封面由通义万相生成；语音播报由语音合成工具生成，文案由本人撰写并人工校核。所有 AI 素材均带可见标识，仅用于课程作业，不对外发布。',
    showCancel: false
  })
}

function logout() {
  uni.showModal({
    title: '退出登录',
    content: '退出后需要重新登录才能发布信息与报名活动。',
    success: (res) => {
      if (!res.confirm) return
      uni.removeStorageSync('token')
      uni.removeStorageSync('userInfo')
      isLogin.value = false
      user.value = {}
      uni.showToast({ title: '已退出', icon: 'none' })
    }
  })
}
</script>

<style scoped>
.page {
  padding-bottom: 40rpx;
}

.profile {
  display: flex;
  align-items: center;
  background: linear-gradient(150deg, #2f7d6b, #4f9c88);
  padding: 40rpx 32rpx;
  border-radius: 0 0 32rpx 32rpx;
}

.avatar {
  width: 110rpx;
  height: 110rpx;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.2);
  color: #fff;
  font-size: 44rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 24rpx;
}

.info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8rpx;
}

.name {
  color: #fff;
  font-size: 34rpx;
  font-weight: 600;
}

.sub {
  color: rgba(255, 255, 255, 0.85);
  font-size: 22rpx;
}

.login-btn {
  background: rgba(255, 255, 255, 0.9);
  color: #2f7d6b;
  font-size: 26rpx;
  padding: 12rpx 32rpx;
  border-radius: 999rpx;
}

.menu {
  padding: 6rpx 24rpx;
}

.menu-item {
  display: flex;
  align-items: center;
  padding: 26rpx 0;
  border-bottom: 1rpx solid #f2f5f8;
}

.menu-item:last-child {
  border-bottom: none;
}

.menu-ico {
  font-size: 32rpx;
  margin-right: 18rpx;
}

.menu-text {
  flex: 1;
  font-size: 28rpx;
}

.arrow {
  color: #b8c2cf;
  font-size: 32rpx;
}

.logout {
  margin: 30rpx 24rpx 0;
  background: #ffffff;
  color: #c0504d;
  font-size: 28rpx;
  height: 84rpx;
  line-height: 84rpx;
  border-radius: 999rpx;
  border: none;
}

.foot {
  text-align: center;
  margin: 40rpx 40rpx 10rpx;
  font-size: 20rpx;
  line-height: 1.8;
}
</style>