<template>
  <view class="page">
    <view v-for="item in rows" :key="item.signup_id" class="card" @click="goDetail(item.id)">
      <view class="row between">
        <text class="title">{{ item.title }}</text>
        <text class="tag">已报名</text>
      </view>
      <text class="muted">{{ item.place }} · {{ shortTime(item.start_time) }}</text>
      <view class="row between foot">
        <text class="muted">报名于 {{ shortTime(item.signup_time) }}</text>
        <text class="link" @click.stop="goDetail(item.id)">查看详情 ›</text>
      </view>
    </view>

    <view v-if="!rows.length" class="empty">
      <text>你还没有报名任何活动</text>
      <text class="muted" @click="goList">去看看近期活动 ›</text>
    </view>
  </view>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { get } from '@/utils/request'
import { shortTime } from '@/common/utils'

const rows = ref([])

async function loadData() {
  try {
    const { data } = await get('/activities/mine', {}, { showLoading: false })
    rows.value = data
  } catch (e) { /* 已提示 */ }
}

const goDetail = (id) => uni.navigateTo({ url: `/pages/activity/detail?id=${id}` })
const goList = () => uni.switchTab({ url: '/pages/activity/list' })

onMounted(loadData)
</script>

<style scoped>
.page {
  padding-bottom: 40rpx;
}

.card {
  display: flex;
  flex-direction: column;
  gap: 10rpx;
}

.title {
  font-size: 29rpx;
  font-weight: 600;
  flex: 1;
  margin-right: 16rpx;
}

.foot {
  margin-top: 10rpx;
  padding-top: 14rpx;
  border-top: 1rpx solid #f2f5f8;
}

.link {
  color: #2f7d6b;
  font-size: 24rpx;
}

.empty {
  display: flex;
  flex-direction: column;
  gap: 20rpx;
  align-items: center;
}

.empty .muted {
  color: #2f7d6b;
}
</style>