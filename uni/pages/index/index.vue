<template>
  <view class="home">
    <!-- 顶部搜索：点击跳失物列表 -->
    <view class="header">
      <view class="greet">
        <text class="hello">你好，{{ userName }}</text>
        <text class="sub">今天校园里有什么新鲜事？</text>
      </view>
      <view class="search" @click="goLost">
        <text class="search-ico">🔍</text>
        <text class="search-text">搜索失物信息</text>
      </view>
    </view>

    <!-- 轮播：图片由 AIGC 生成，右下角带 AI 生成标识 -->
    <swiper class="banner" indicator-dots autoplay circular :interval="4000" :duration="500">
      <swiper-item v-for="(b, i) in banners" :key="i">
        <view class="banner-item" @click="handleBanner(b)">
          <image class="banner-img" :src="b.image" mode="aspectFill" />
          <view class="banner-mask">
            <text class="banner-title">{{ b.title }}</text>
            <text class="banner-desc">{{ b.desc }}</text>
          </view>
          <text class="ai-badge">AI 生成</text>
        </view>
      </swiper-item>
    </swiper>

    <!-- 功能入口 -->
    <view class="grid card">
      <view v-for="item in entries" :key="item.text" class="grid-item" @click="handleEntry(item)">
        <view class="grid-icon" :style="{ background: item.bg }">
          <text class="grid-emoji">{{ item.icon }}</text>
        </view>
        <text class="grid-text">{{ item.text }}</text>
      </view>
    </view>

    <!-- 数据概览 -->
    <view class="stats card">
      <view class="stat">
        <text class="stat-num">{{ stats.lost || 0 }}</text>
        <text class="muted">待认领信息</text>
      </view>
      <view class="divider"></view>
      <view class="stat">
        <text class="stat-num">{{ stats.activity || 0 }}</text>
        <text class="muted">可报名活动</text>
      </view>
      <view class="divider"></view>
      <view class="stat">
        <text class="stat-num">{{ mySignupCount }}</text>
        <text class="muted">我已报名</text>
      </view>
    </view>

    <!-- 通知 -->
    <view class="section-head">
      <text class="section-title">校园通知</text>
      <text class="muted">{{ notices.length }} 条</text>
    </view>
    <view class="card notice-list">
      <view v-for="n in notices" :key="n.id" class="notice-item">
        <text class="notice-dot"></text>
        <view class="notice-body">
          <text class="notice-title">{{ n.title }}</text>
          <text class="muted">{{ shortTime(n.created_at) }}</text>
        </view>
      </view>
      <view v-if="!notices.length" class="empty">暂无通知</view>
    </view>

    <!-- 近期活动 -->
    <view class="section-head">
      <text class="section-title">近期活动</text>
      <text class="more" @click="goActivity">全部 ›</text>
    </view>
    <view v-for="a in activities" :key="a.id" class="card act" @click="goActDetail(a.id)">
      <image class="act-cover" :src="a.cover || '/static/images/activity-1.webp'" mode="aspectFill" />
      <view class="act-info">
        <text class="act-title">{{ a.title }}</text>
        <text class="muted">{{ a.place }} · {{ shortTime(a.start_time) }}</text>
      </view>
    </view>
    <view v-if="!activities.length" class="empty">暂无活动</view>

    <view class="foot muted">
      本页图片与配音由 AIGC 生成，仅用于课程学习 · 素材来源见 docs/prompts.md
    </view>
  </view>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { onShow, onPullDownRefresh } from '@dcloudio/uni-app'
import { get } from '@/utils/request'
import { shortTime } from '@/common/utils'

const userName = ref('同学')
const stats = ref({})
const notices = ref([])
const activities = ref([])
const mySignupCount = ref(0)

const banners = [
  {
    image: '/static/images/banner-lost.webp',
    title: '失物招领',
    desc: '丢了东西别着急，先来这里找一找',
    path: '/pages/lost/list'
  },
  {
    image: '/static/images/banner-activity.webp',
    title: '校园活动',
    desc: '讲座、志愿、文体，一键报名',
    path: '/pages/activity/list'
  },
  {
    image: '/static/images/banner-course.webp',
    title: '我的课表',
    desc: '按周查看，再也不走错教室',
    path: '/pages/course/course'
  }
]

const entries = [
  { text: '失物招领', icon: '🎒', bg: '#e8f3f0', path: '/pages/lost/list' },
  { text: '发布信息', icon: '📝', bg: '#eef4ff', path: '/pages/lost/publish' },
  { text: '活动报名', icon: '🎪', bg: '#fdf2e6', path: '/pages/activity/list' },
  { text: '我的课表', icon: '📅', bg: '#f7eef7', path: '/pages/course/course' }
]

// tabBar 页面必须用 switchTab 打开，navigateTo 会抛 "can not navigateTo a tabbar page"
const TAB_PAGES = ['/pages/index/index', '/pages/lost/list', '/pages/activity/list', '/pages/mine/mine']

function go(path) {
  if (!path) return
  const base = path.split('?')[0]
  if (TAB_PAGES.includes(base)) uni.switchTab({ url: base })
  else uni.navigateTo({ url: path })
}

function handleBanner(b) {
  go(b.path)
}

function handleEntry(item) {
  go(item.path)
}

const goLost = () => uni.switchTab({ url: '/pages/lost/list' })
const goActivity = () => uni.switchTab({ url: '/pages/activity/list' })
const goActDetail = (id) => uni.navigateTo({ url: `/pages/activity/detail?id=${id}` })

async function loadData() {
  try {
    const { data } = await get('/mobile/home', {}, { showLoading: false })
    stats.value = data.stats || {}
    notices.value = data.notices || []
    activities.value = data.activities || []
    const user = uni.getStorageSync('userInfo')
    if (user?.name) userName.value = user.name
    if (uni.getStorageSync('token')) {
      const mine = await get('/activities/mine', {}, { showLoading: false })
      mySignupCount.value = mine.data.length
    }
  } catch (e) {
    console.warn('首页数据加载失败', e)
  }
}

onMounted(loadData)

onShow(() => {
  // 从其他页返回时刷新报名数，保证数据不过期
  if (uni.getStorageSync('token')) {
    get('/activities/mine', {}, { showLoading: false })
      .then((res) => { mySignupCount.value = res.data.length })
      .catch(() => {})
  }
})

onPullDownRefresh(async () => {
  await loadData()
  uni.stopPullDownRefresh()
})
</script>

<style scoped>
.home {
  padding-bottom: 40rpx;
}

.header {
  background: linear-gradient(160deg, #2f7d6b, #4f9c88);
  padding: 30rpx 32rpx 40rpx;
  border-radius: 0 0 32rpx 32rpx;
}

.greet {
  display: flex;
  flex-direction: column;
  margin-bottom: 24rpx;
}

.hello {
  color: #ffffff;
  font-size: 38rpx;
  font-weight: 600;
}

.sub {
  color: rgba(255, 255, 255, 0.8);
  font-size: 24rpx;
  margin-top: 8rpx;
}

.search {
  background: rgba(255, 255, 255, 0.92);
  border-radius: 999rpx;
  padding: 16rpx 24rpx;
  display: flex;
  align-items: center;
}

.search-text {
  color: #9aa7b6;
  font-size: 26rpx;
  margin-left: 10rpx;
}

.banner {
  height: 300rpx;
  margin: 24rpx;
  border-radius: 24rpx;
  overflow: hidden;
}

.banner-item {
  position: relative;
  width: 100%;
  height: 100%;
}

.banner-img {
  width: 100%;
  height: 100%;
}

.banner-mask {
  position: absolute;
  left: 0;
  bottom: 0;
  right: 0;
  padding: 40rpx 24rpx 20rpx;
  background: linear-gradient(180deg, transparent, rgba(0, 0, 0, 0.55));
  display: flex;
  flex-direction: column;
}

.banner-title {
  color: #ffffff;
  font-size: 32rpx;
  font-weight: 600;
}

.banner-desc {
  color: rgba(255, 255, 255, 0.85);
  font-size: 22rpx;
  margin-top: 6rpx;
}

.grid {
  display: flex;
  justify-content: space-around;
  padding: 28rpx 10rpx;
}

.grid-item {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.grid-icon {
  width: 92rpx;
  height: 92rpx;
  border-radius: 24rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}

.grid-emoji {
  font-size: 40rpx;
}

.grid-text {
  font-size: 24rpx;
  margin-top: 12rpx;
  color: #42505f;
}

.stats {
  display: flex;
  align-items: center;
  justify-content: space-around;
  padding: 26rpx 0;
}

.stat {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.stat-num {
  font-size: 38rpx;
  font-weight: 700;
  color: #2f7d6b;
}

.divider {
  width: 1rpx;
  height: 48rpx;
  background: #edf1f5;
}

.section-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin: 32rpx 32rpx 0;
}

.section-title {
  font-size: 30rpx;
  font-weight: 600;
}

.more {
  color: #2f7d6b;
  font-size: 24rpx;
}

.notice-list {
  padding: 8rpx 24rpx;
}

.notice-item {
  display: flex;
  align-items: flex-start;
  padding: 20rpx 0;
  border-bottom: 1rpx solid #f0f3f7;
}

.notice-item:last-child {
  border-bottom: none;
}

.notice-dot {
  width: 12rpx;
  height: 12rpx;
  border-radius: 50%;
  background: #2f7d6b;
  margin: 14rpx 16rpx 0 0;
  flex-shrink: 0;
}

.notice-body {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.notice-title {
  font-size: 26rpx;
  margin-bottom: 6rpx;
}

.act {
  display: flex;
  align-items: center;
  padding: 20rpx;
}

.act-cover {
  width: 150rpx;
  height: 100rpx;
  border-radius: 14rpx;
  flex-shrink: 0;
  background: #e8f3f0;
}

.act-info {
  flex: 1;
  margin-left: 18rpx;
  display: flex;
  flex-direction: column;
}

.act-title {
  font-size: 28rpx;
  font-weight: 500;
  margin-bottom: 8rpx;
}

.foot {
  text-align: center;
  margin: 30rpx 40rpx 10rpx;
  font-size: 20rpx;
  line-height: 1.6;
}
</style>