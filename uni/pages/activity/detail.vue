<template>
  <view class="page" v-if="detail.id">
    <view class="cover-wrap">
      <image class="cover" :src="detail.cover || '/static/images/activity-1.webp'" mode="aspectFill" lazy-load />
      <text class="ai-badge">AI 生成</text>
    </view>

    <view class="card">
      <text class="title">{{ detail.title }}</text>
      <view class="row gap">
        <text class="tag">{{ detail.category }}</text>
        <text class="tag" :class="{ full: detail.remain === 0 }">
          {{ detail.remain > 0 ? `余 ${detail.remain} 名额` : '名额已满' }}
        </text>
      </view>

      <view class="field">
        <text class="label">时间</text>
        <text class="value">{{ detail.start_time }} 至 {{ detail.end_time }}</text>
      </view>
      <view class="field">
        <text class="label">地点</text>
        <text class="value">{{ detail.place }}</text>
      </view>
      <view class="field">
        <text class="label">报名截止</text>
        <text class="value">{{ detail.signup_deadline }}</text>
      </view>
      <view class="field">
        <text class="label">已报名</text>
        <text class="value">{{ detail.signed_count }} / {{ detail.capacity }} 人</text>
      </view>
    </view>

    <view class="card">
      <text class="sub-title">活动介绍</text>
      <text class="desc">{{ detail.description || '主办方暂未填写详细介绍' }}</text>
    </view>

    <view class="card video-card">
      <text class="sub-title">活动宣传片</text>
      <video
        class="promo"
        src="/static/video/activity-promo.mp4"
        :poster="'/static/images/banner-activity.webp'"
        controls
        object-fit="cover"
        :enable-progress-gesture="false"
      />
      <text class="muted video-tip">AIGC 生成 · 5 秒 · H.264/MP4，点击播放，不自动播放以免消耗流量</text>
    </view>

    <view class="card audio-card">
      <view class="row between">
        <view class="row">
          <text class="audio-ico">🔊</text>
          <view class="audio-info">
            <text class="audio-title">活动语音播报</text>
            <text class="muted">AI 配音 · {{ playing ? '播放中' : '点击播放' }}</text>
          </view>
        </view>
        <view class="play-btn" @click="toggleAudio">
          {{ playing ? '暂停' : '播放' }}
        </view>
      </view>
      <text class="muted audio-tip">本段语音由 AIGC 语音合成生成，仅用于课程演示</text>
    </view>

    <view class="actions">
      <button v-if="detail.my_signed" class="btn-ghost" @click="cancelSignup">取消报名</button>
      <button v-else class="btn-primary" :disabled="detail.remain === 0" @click="signup">立即报名</button>
      <button class="btn-ghost" @click="goMine">我的报名</button>
    </view>
  </view>
  <view v-else class="empty">加载中…</view>
</template>

<script setup>
import { ref } from 'vue'
import { onLoad, onUnload } from '@dcloudio/uni-app'
import { get, post, del } from '@/utils/request'

const detail = ref({})
const playing = ref(false)
let audioCtx = null

async function loadDetail(id) {
  const { data } = await get(`/mobile/activities/${id}`, {}, { showLoading: false })
  detail.value = data
}

onLoad(async (options) => {
  try {
    await loadDetail(options.id)
  } catch (e) {
    uni.showToast({ title: '活动不存在', icon: 'none' })
  }
})

function ensureToken() {
  if (!uni.getStorageSync('token')) {
    uni.navigateTo({ url: '/pages/login/login' })
    return false
  }
  return true
}

async function signup() {
  if (!ensureToken()) return
  try {
    await post(`/activities/${detail.value.id}/signup`, { remark: '' })
    uni.showToast({ title: '报名成功', icon: 'success' })
    await loadDetail(detail.value.id)
  } catch (e) { /* 已提示（如名额已满、重复报名） */ }
}

function cancelSignup() {
  uni.showModal({
    title: '取消报名',
    content: '确定要取消这次报名吗？名额会释放给其他同学。',
    success: async (res) => {
      if (!res.confirm) return
      try {
        await del(`/activities/${detail.value.id}/signup`)
        uni.showToast({ title: '已取消报名', icon: 'none' })
        await loadDetail(detail.value.id)
      } catch (e) { /* 已提示 */ }
    }
  })
}

const goMine = () => uni.navigateTo({ url: '/pages/activity/mine' })

/** 用 uni.createInnerAudioContext 播放 AI 播报，注意卸载时销毁 */
function toggleAudio() {
  if (!audioCtx) {
    audioCtx = uni.createInnerAudioContext()
    audioCtx.src = '/static/audio/activity-intro.mp3'
    audioCtx.onPlay(() => { playing.value = true })
    audioCtx.onPause(() => { playing.value = false })
    audioCtx.onEnded(() => { playing.value = false })
    audioCtx.onError(() => {
      playing.value = false
      uni.showToast({ title: '音频加载失败', icon: 'none' })
    })
  }
  if (playing.value) {
    audioCtx.pause()
  } else {
    audioCtx.play()
  }
}

onUnload(() => {
  if (audioCtx) {
    audioCtx.destroy()
    audioCtx = null
  }
})
</script>

<style scoped>
.page {
  padding-bottom: 60rpx;
}

.cover-wrap {
  position: relative;
  width: 100%;
  height: 360rpx;
}

.cover {
  width: 100%;
  height: 100%;
  background: #e8f3f0;
}

.title {
  font-size: 38rpx;
  font-weight: 600;
  line-height: 1.4;
  display: block;
  margin-bottom: 16rpx;
}

.gap {
  gap: 12rpx;
  margin-bottom: 16rpx;
}

.tag.full {
  background: #fbeceb;
  color: #c0504d;
}

.field {
  display: flex;
  padding: 16rpx 0;
  border-bottom: 1rpx solid #f2f5f8;
}

.field:last-child {
  border-bottom: none;
}

.label {
  width: 150rpx;
  color: #8a97a8;
  font-size: 26rpx;
  flex-shrink: 0;
}

.value {
  flex: 1;
  font-size: 27rpx;
  line-height: 1.5;
}

.sub-title {
  font-size: 28rpx;
  font-weight: 600;
  display: block;
  margin-bottom: 14rpx;
}

.desc {
  font-size: 27rpx;
  line-height: 1.8;
  color: #42505f;
}

.audio-card {
  display: flex;
  flex-direction: column;
  gap: 14rpx;
}

.video-card {
  display: flex;
  flex-direction: column;
  gap: 14rpx;
}

.promo {
  width: 100%;
  height: 380rpx;
  border-radius: 16rpx;
  background: #e8f3f0;
}

.video-tip {
  font-size: 20rpx;
}

.audio-ico {
  font-size: 40rpx;
  margin-right: 16rpx;
}

.audio-info {
  display: flex;
  flex-direction: column;
}

.audio-title {
  font-size: 27rpx;
}

.play-btn {
  background: #2f7d6b;
  color: #fff;
  font-size: 24rpx;
  padding: 12rpx 30rpx;
  border-radius: 999rpx;
}

.audio-tip {
  font-size: 20rpx;
}

.actions {
  display: flex;
  gap: 20rpx;
  padding: 10rpx 24rpx;
}

.actions button {
  flex: 1;
  height: 88rpx;
  line-height: 88rpx;
  font-size: 28rpx;
  border: none;
}
</style>