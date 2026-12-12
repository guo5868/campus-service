<template>
  <view class="page">
    <view class="card head">
      <view class="row between">
        <text class="class-name">{{ className }}</text>
        <view class="week-ctrl">
          <text class="week-btn" @click="changeWeek(-1)">−</text>
          <text class="week-text">第 {{ week }} 周</text>
          <text class="week-btn" @click="changeWeek(1)">＋</text>
        </view>
      </view>
      <text class="muted">左右切换周次，查看当周课程</text>
    </view>

    <view v-for="day in days" :key="day.value" class="card day">
      <view class="row between day-head">
        <text class="day-title">{{ day.label }}</text>
        <text class="muted">{{ grouped[day.value]?.length || 0 }} 节课</text>
      </view>
      <view v-if="!grouped[day.value]?.length" class="free muted">今天没有课，可以自习或休息</view>
      <view v-for="c in grouped[day.value]" :key="c.id" class="course">
        <view class="course-line">
          <text class="section">{{ sectionText(c.section_start, c.section_end) }}</text>
          <text class="course-name">{{ c.course_name }}</text>
        </view>
        <view class="row between">
          <text class="muted">{{ c.place || '地点待定' }}</text>
          <text class="muted">{{ c.teacher || '' }}</text>
        </view>
      </view>
    </view>

    <view class="foot muted">
      课表按班级与周次查询，第 {{ week }} 周 · 数据来自教务导入
    </view>
  </view>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { get } from '@/utils/request'
import { sectionText } from '@/common/utils'

const days = [
  { label: '周一', value: 1 },
  { label: '周二', value: 2 },
  { label: '周三', value: 3 },
  { label: '周四', value: 4 },
  { label: '周五', value: 5 },
  { label: '周六', value: 6 },
  { label: '周日', value: 7 }
]

const className = ref(uni.getStorageSync('class_name') || '数字媒体技术2401')
const week = ref(uni.getStorageSync('week') || 12)
const rows = ref([])

const grouped = computed(() => {
  const map = {}
  for (const c of rows.value) {
    if (!map[c.weekday]) map[c.weekday] = []
    map[c.weekday].push(c)
  }
  return map
})

async function loadCourses() {
  try {
    const { data } = await get('/courses', { class_name: className.value, week: week.value }, { showLoading: false })
    rows.value = data
    uni.setStorageSync('week', week.value)
  } catch (e) { /* 已提示 */ }
}

function changeWeek(delta) {
  const next = week.value + delta
  if (next < 1 || next > 20) return
  week.value = next
  loadCourses()
}

onMounted(loadCourses)
</script>

<style scoped>
.page {
  padding-bottom: 40rpx;
}

.head {
  display: flex;
  flex-direction: column;
  gap: 12rpx;
}

.class-name {
  font-size: 32rpx;
  font-weight: 600;
}

.week-ctrl {
  display: flex;
  align-items: center;
  gap: 16rpx;
}

.week-btn {
  width: 52rpx;
  height: 52rpx;
  border-radius: 50%;
  background: #e8f3f0;
  color: #2f7d6b;
  text-align: center;
  line-height: 52rpx;
  font-size: 30rpx;
}

.week-text {
  font-size: 26rpx;
  color: #2f7d6b;
}

.day {
  padding: 20rpx 24rpx;
}

.day-head {
  margin-bottom: 12rpx;
}

.day-title {
  font-size: 28rpx;
  font-weight: 600;
}

.free {
  font-size: 24rpx;
  padding: 10rpx 0;
}

.course {
  background: #f7faf9;
  border-left: 6rpx solid #2f7d6b;
  border-radius: 12rpx;
  padding: 16rpx 20rpx;
  margin-bottom: 14rpx;
}

.course-line {
  display: flex;
  align-items: center;
  gap: 14rpx;
  margin-bottom: 8rpx;
}

.section {
  font-size: 22rpx;
  color: #2f7d6b;
  background: #e8f3f0;
  padding: 4rpx 12rpx;
  border-radius: 8rpx;
}

.course-name {
  font-size: 28rpx;
  font-weight: 500;
}

.foot {
  text-align: center;
  font-size: 20rpx;
  margin: 20rpx 40rpx;
}
</style>