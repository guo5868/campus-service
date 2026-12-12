<template>
  <view class="page">
    <view class="filter">
      <view
        v-for="t in tabs"
        :key="t.value"
        class="filter-item"
        :class="{ active: query.category === t.value }"
        @click="switchCategory(t.value)"
      >
        {{ t.label }}
      </view>
    </view>

    <view v-for="item in rows" :key="item.id" class="card act" @click="goDetail(item.id)">
      <view class="cover-wrap">
        <image class="cover" :src="item.cover || '/static/images/activity-1.webp'" mode="aspectFill" lazy-load />
        <text class="ai-badge">AI 生成</text>
      </view>
      <view class="info">
        <text class="title">{{ item.title }}</text>
        <text class="muted">{{ item.place }}</text>
        <text class="muted">{{ shortTime(item.start_time) }} · {{ daysLeft(item.start_time) }}</text>
        <view class="row between status">
          <text class="tag">{{ item.category }}</text>
          <text class="muted">
            {{ item.remain > 0 ? `余 ${item.remain} 个名额` : '名额已满' }}
          </text>
        </view>
      </view>
    </view>

    <view v-if="!loading && !rows.length" class="empty">暂无活动</view>
    <view v-if="rows.length" class="load-more muted">
      {{ finished ? '没有更多了' : '上拉加载更多' }}
    </view>
  </view>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { onPullDownRefresh, onReachBottom, onShow } from '@dcloudio/uni-app'
import { get } from '@/utils/request'
import { shortTime, daysLeft } from '@/common/utils'

const tabs = [
  { label: '全部', value: '' },
  { label: '讲座', value: '讲座' },
  { label: '志愿', value: '志愿' },
  { label: '文体', value: '文体' },
  { label: '社团', value: '社团' }
]

const rows = ref([])
const loading = ref(false)
const finished = ref(false)
const total = ref(0)
const query = reactive({ category: '', page: 1, limit: 10 })

async function fetchList(reset = false) {
  if (loading.value) return
  loading.value = true
  if (reset) {
    query.page = 1
    finished.value = false
  }
  try {
    const params = { page: query.page, limit: query.limit, status: 'published' }
    if (query.category) params.category = query.category
    const res = await get('/mobile/activities', params, { showLoading: false })
    rows.value = reset ? res.data : [...rows.value, ...res.data]
    total.value = res.total || 0
    finished.value = rows.value.length >= total.value || res.data.length < query.limit
  } catch (e) {
    finished.value = true
  } finally {
    loading.value = false
  }
}

function switchCategory(val) {
  query.category = val
  fetchList(true)
}

const goDetail = (id) => uni.navigateTo({ url: `/pages/activity/detail?id=${id}` })

onMounted(() => fetchList(true))
onShow(() => fetchList(true))

onPullDownRefresh(async () => {
  await fetchList(true)
  uni.stopPullDownRefresh()
})

onReachBottom(() => {
  if (finished.value || loading.value) return
  query.page += 1
  fetchList(false)
})
</script>

<style scoped>
.page {
  padding-bottom: 40rpx;
}

.filter {
  display: flex;
  gap: 14rpx;
  padding: 20rpx 24rpx;
  overflow-x: auto;
  white-space: nowrap;
}

.filter-item {
  font-size: 26rpx;
  color: #5d6b7a;
  background: #ffffff;
  padding: 10rpx 26rpx;
  border-radius: 999rpx;
  flex-shrink: 0;
}

.filter-item.active {
  background: #2f7d6b;
  color: #fff;
}

.act {
  padding: 0;
  overflow: hidden;
}

.cover-wrap {
  position: relative;
  width: 100%;
  height: 280rpx;
}

.cover {
  width: 100%;
  height: 100%;
  background: #e8f3f0;
}

.info {
  padding: 22rpx 24rpx 24rpx;
  display: flex;
  flex-direction: column;
  gap: 8rpx;
}

.title {
  font-size: 32rpx;
  font-weight: 600;
  line-height: 1.4;
}

.status {
  margin-top: 10rpx;
}

.load-more {
  text-align: center;
  padding: 24rpx;
  font-size: 22rpx;
}
</style>