<template>
  <view class="page" v-if="detail.id">
    <view class="card head">
      <view class="row between">
        <text class="tag" :class="{ warn: detail.type === 'lost' }">
          {{ detail.type === 'found' ? '招领' : '寻物' }}
        </text>
        <text class="muted">{{ detail.status === 'open' ? '待认领' : '已认领' }}</text>
      </view>
      <text class="title">{{ detail.title }}</text>
      <view class="meta">
        <text class="muted">分类：{{ detail.category }}</text>
        <text class="muted">浏览 {{ detail.views }} 次</text>
      </view>
    </view>

    <view class="card">
      <view class="field">
        <text class="label">地点</text>
        <text class="value">{{ detail.place }}</text>
      </view>
      <view class="field">
        <text class="label">时间</text>
        <text class="value">{{ detail.happen_time }}</text>
      </view>
      <view class="field">
        <text class="label">描述</text>
        <text class="value desc">{{ detail.description || '发布者未填写更多描述' }}</text>
      </view>
      <view class="field">
        <text class="label">联系方式</text>
        <view class="row">
          <text class="value">{{ detail.contact || '未填写' }}</text>
          <text v-if="detail.contact" class="copy" @click="copyContact">复制</text>
        </view>
      </view>
      <view class="muted tip">为保护隐私，联系方式在列表中已脱敏；如需联系请复制后自行核对。</view>
    </view>

    <view class="card">
      <view class="row between">
        <view class="row">
          <view class="avatar">{{ (detail.publisher_name || '匿').slice(0, 1) }}</view>
          <view class="pub">
            <text class="pub-name">{{ detail.publisher_name || '匿名同学' }}</text>
            <text class="muted">{{ detail.publisher_college || '未填写学院' }}</text>
          </view>
        </view>
        <text class="muted">发布于 {{ shortTime(detail.created_at) }}</text>
      </view>
    </view>

    <view v-if="isOwner" class="actions">
      <button class="btn-ghost" @click="toggleStatus">
        {{ detail.status === 'open' ? '标记为已认领' : '重新开放' }}
      </button>
      <button class="btn-primary" @click="removeItem">删除信息</button>
    </view>

    <view class="foot muted">
      信息由用户发布，平台仅提供展示 · 图片如为 AIGC 生成，将标注「AI 生成」
    </view>
  </view>
  <view v-else class="empty">加载中…</view>
</template>

<script setup>
import { computed, ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { get, put, del } from '@/utils/request'
import { shortTime } from '@/common/utils'

const detail = ref({})
const currentId = ref('')

const isOwner = computed(() => {
  const user = uni.getStorageSync('userInfo')
  return !!user && user.id === detail.value.user_id
})

onLoad(async (options) => {
  currentId.value = options.id
  try {
    const { data } = await get(`/mobile/lost-items/${options.id}`, {}, { showLoading: false })
    detail.value = data
  } catch (e) {
    uni.showToast({ title: '信息不存在或已删除', icon: 'none' })
  }
})

function copyContact() {
  uni.setClipboardData({
    data: detail.value.contact,
    success: () => uni.showToast({ title: '已复制', icon: 'none' })
  })
}

async function toggleStatus() {
  const next = detail.value.status === 'open' ? 'closed' : 'open'
  try {
    await put(`/lost-items/${detail.value.id}/status`, { status: next })
    detail.value.status = next
    uni.showToast({ title: '状态已更新', icon: 'none' })
  } catch (e) { /* 已提示 */ }
}

function removeItem() {
  uni.showModal({
    title: '删除确认',
    content: '删除后不可恢复，确定继续吗？',
    success: async (res) => {
      if (!res.confirm) return
      try {
        await del(`/lost-items/${detail.value.id}`)
        uni.showToast({ title: '已删除', icon: 'success' })
        setTimeout(() => uni.navigateBack(), 600)
      } catch (e) { /* 已提示 */ }
    }
  })
}
</script>

<style scoped>
.page {
  padding-bottom: 40rpx;
}

.head {
  display: flex;
  flex-direction: column;
  gap: 14rpx;
}

.tag.warn {
  background: #fdf2e6;
  color: #c98a2e;
}

.title {
  font-size: 36rpx;
  font-weight: 600;
  line-height: 1.5;
}

.meta {
  display: flex;
  gap: 24rpx;
}

.field {
  display: flex;
  padding: 18rpx 0;
  border-bottom: 1rpx solid #f2f5f8;
}

.field:last-of-type {
  border-bottom: none;
}

.label {
  width: 140rpx;
  color: #8a97a8;
  font-size: 26rpx;
  flex-shrink: 0;
}

.value {
  flex: 1;
  font-size: 27rpx;
  line-height: 1.6;
}

.desc {
  color: #42505f;
}

.copy {
  color: #2f7d6b;
  font-size: 24rpx;
  margin-left: 16rpx;
}

.tip {
  margin-top: 10rpx;
  line-height: 1.6;
}

.avatar {
  width: 72rpx;
  height: 72rpx;
  border-radius: 50%;
  background: #e8f3f0;
  color: #2f7d6b;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 28rpx;
  margin-right: 16rpx;
}

.pub {
  display: flex;
  flex-direction: column;
}

.pub-name {
  font-size: 27rpx;
}

.actions {
  display: flex;
  gap: 20rpx;
  padding: 10rpx 24rpx;
}

.actions button {
  flex: 1;
  font-size: 28rpx;
  height: 84rpx;
  line-height: 84rpx;
  border: none;
}

.foot {
  text-align: center;
  margin: 30rpx 40rpx;
  font-size: 20rpx;
  line-height: 1.6;
}
</style>