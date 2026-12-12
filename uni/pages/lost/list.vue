<template>
  <view class="page">
    <!-- 搜索与类型筛选 -->
    <view class="search-bar">
      <input
        v-model="keyword"
        class="search-input"
        placeholder="搜索标题、地点"
        confirm-type="search"
        @confirm="handleSearch"
      />
      <text class="search-btn" @click="handleSearch">搜索</text>
    </view>

    <view class="filter">
      <view
        v-for="t in typeTabs"
        :key="t.value"
        class="filter-item"
        :class="{ active: query.type === t.value }"
        @click="switchType(t.value)"
      >
        {{ t.label }}
      </view>
      <picker class="cat-picker" :range="categoryLabels" @change="handleCategoryChange">
        <view class="cat-text">{{ query.category || '全部分类' }} ▾</view>
      </picker>
    </view>

    <!-- 列表 -->
    <view v-for="item in rows" :key="item.id" class="card item" @click="goDetail(item.id)">
      <view class="row between">
        <view class="row">
          <text class="tag" :class="{ warn: item.type === 'lost' }">
            {{ item.type === 'found' ? '招领' : '寻物' }}
          </text>
          <text class="cat">{{ item.category }}</text>
        </view>
        <text class="muted">{{ shortTime(item.created_at) }}</text>
      </view>
      <text class="title">{{ item.title }}</text>
      <text class="desc">{{ item.place }}</text>
      <view class="row between foot">
        <text class="muted">发布人：{{ item.publisher_name || '匿名' }}</text>
        <text class="muted">{{ item.status === 'open' ? '待认领' : '已认领' }}</text>
      </view>
    </view>

    <view v-if="!loading && !rows.length" class="empty">
      <text>没有找到相关信息</text>
      <text class="muted">换个关键词，或者发布一条试试</text>
    </view>

    <view v-if="rows.length" class="load-more muted">
      {{ finished ? '没有更多了' : '上拉加载更多' }}
    </view>

    <!-- 发布按钮 -->
    <view class="fab" @click="goPublish">＋</view>
  </view>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { onPullDownRefresh, onReachBottom } from '@dcloudio/uni-app'
import { get } from '@/utils/request'
import { CATEGORIES, shortTime } from '@/common/utils'

const typeTabs = [
  { label: '全部', value: '' },
  { label: '招领', value: 'found' },
  { label: '寻物', value: 'lost' }
]

const categoryLabels = ['全部分类', ...CATEGORIES]

const keyword = ref('')
const rows = ref([])
const loading = ref(false)
const finished = ref(false)
const total = ref(0)

const query = reactive({ type: '', category: '', page: 1, limit: 10 })

async function fetchList(reset = false) {
  if (loading.value) return
  loading.value = true
  if (reset) {
    query.page = 1
    finished.value = false
  }
  try {
    const params = { page: query.page, limit: query.limit }
    if (query.type) params.type = query.type
    if (query.category) params.category = query.category
    if (keyword.value) params.keyword = keyword.value

    const res = await get('/mobile/lost-items', params)
    rows.value = reset ? res.data : [...rows.value, ...res.data]
    total.value = res.total || 0
    finished.value = rows.value.length >= total.value || res.data.length < query.limit
  } catch (e) {
    finished.value = true
  } finally {
    loading.value = false
  }
}

function handleSearch() {
  fetchList(true)
}

function switchType(val) {
  query.type = val
  fetchList(true)
}

function handleCategoryChange(e) {
  const idx = Number(e.detail.value)
  query.category = idx === 0 ? '' : categoryLabels[idx]
  fetchList(true)
}

const goDetail = (id) => uni.navigateTo({ url: `/pages/lost/detail?id=${id}` })

function goPublish() {
  if (!uni.getStorageSync('token')) {
    uni.navigateTo({ url: '/pages/login/login' })
    return
  }
  uni.navigateTo({ url: '/pages/lost/publish' })
}

onMounted(() => fetchList(true))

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
  padding-bottom: 60rpx;
}

.search-bar {
  display: flex;
  align-items: center;
  background: #ffffff;
  margin: 20rpx 24rpx 0;
  border-radius: 999rpx;
  padding: 4rpx 8rpx 4rpx 24rpx;
}

.search-input {
  flex: 1;
  font-size: 26rpx;
  height: 68rpx;
}

.search-btn {
  color: #2f7d6b;
  font-size: 26rpx;
  padding: 10rpx 24rpx;
}

.filter {
  display: flex;
  align-items: center;
  padding: 16rpx 24rpx;
  gap: 14rpx;
}

.filter-item {
  font-size: 26rpx;
  color: #5d6b7a;
  padding: 10rpx 26rpx;
  background: #ffffff;
  border-radius: 999rpx;
}

.filter-item.active {
  background: #2f7d6b;
  color: #ffffff;
}

.cat-picker {
  margin-left: auto;
}

.cat-text {
  font-size: 24rpx;
  color: #5d6b7a;
  background: #ffffff;
  padding: 10rpx 20rpx;
  border-radius: 999rpx;
}

.item {
  display: flex;
  flex-direction: column;
  gap: 10rpx;
}

.tag.warn {
  background: #fdf2e6;
  color: #c98a2e;
}

.cat {
  font-size: 22rpx;
  color: #8a97a8;
  margin-left: 12rpx;
}

.title {
  font-size: 30rpx;
  font-weight: 600;
  line-height: 1.5;
}

.desc {
  font-size: 25rpx;
  color: #6b7c8f;
}

.foot {
  margin-top: 6rpx;
  padding-top: 12rpx;
  border-top: 1rpx solid #f0f3f7;
}

.load-more {
  text-align: center;
  padding: 24rpx;
  font-size: 22rpx;
}

.fab {
  position: fixed;
  right: 40rpx;
  bottom: 60rpx;
  width: 100rpx;
  height: 100rpx;
  border-radius: 50%;
  background: #2f7d6b;
  color: #ffffff;
  font-size: 48rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 8rpx 24rpx rgba(47, 125, 107, 0.35);
}
</style>