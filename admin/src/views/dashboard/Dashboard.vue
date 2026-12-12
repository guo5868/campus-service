<template>
  <div>
    <el-row :gutter="16">
      <el-col v-for="card in cards" :key="card.label" :xs="24" :sm="12" :md="6">
        <div class="stat-card">
          <div class="stat-icon" :style="{ background: card.bg, color: card.color }">
            <el-icon :size="20"><component :is="card.icon" /></el-icon>
          </div>
          <div>
            <p class="stat-label">{{ card.label }}</p>
            <p class="stat-value">{{ card.value }}</p>
          </div>
        </div>
      </el-col>
    </el-row>

    <el-row :gutter="16" class="mt">
      <el-col :xs="24" :md="14">
        <div class="page-card">
          <h3 class="page-title">近 7 天新增失物信息</h3>
          <div class="chart">
            <div v-for="item in trend" :key="item.date" class="bar-wrap">
              <span class="bar-value">{{ item.count }}</span>
              <div class="bar" :style="{ height: barHeight(item.count) }"></div>
              <span class="bar-label">{{ item.date }}</span>
            </div>
          </div>
          <p class="muted">说明：柱状图用纯 CSS 绘制，避免为一张图表引入额外图表库。</p>
        </div>
      </el-col>

      <el-col :xs="24" :md="10">
        <div class="page-card">
          <h3 class="page-title">待办与提示</h3>
          <el-timeline>
            <el-timeline-item
              v-for="(n, i) in notices"
              :key="n.id"
              :timestamp="shortTime(n.created_at)"
              :type="i === 0 ? 'primary' : ''"
            >
              {{ n.title }}
            </el-timeline-item>
          </el-timeline>
          <el-empty v-if="!notices.length" description="暂无通知" :image-size="70" />
        </div>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { getOverview, getNotices } from '@/api/system'
import { shortTime } from '@/utils/format'

const overview = ref({ lost: {}, activity: {}, user: {}, trend: [] })
const notices = ref([])

const trend = computed(() => overview.value.trend || [])

const cards = computed(() => [
  {
    label: '开放中的失物信息',
    value: overview.value.lost?.open ?? 0,
    icon: 'Search',
    bg: '#e8f3f0',
    color: '#2f7d6b'
  },
  {
    label: '已认领',
    value: overview.value.lost?.closed ?? 0,
    icon: 'CircleCheck',
    bg: '#eef4ff',
    color: '#3b6fd4'
  },
  {
    label: '进行中的活动',
    value: overview.value.activity?.published ?? 0,
    icon: 'Calendar',
    bg: '#fdf2e6',
    color: '#c98a2e'
  },
  {
    label: '累计报名人次',
    value: overview.value.activity?.signup ?? 0,
    icon: 'User',
    bg: '#f7eef7',
    color: '#8a5a9e'
  }
])

function barHeight(count) {
  const max = Math.max(...trend.value.map((t) => t.count), 1)
  return `${Math.round((count / max) * 120) + 6}px`
}

onMounted(async () => {
  try {
    const { data } = await getOverview()
    overview.value = data
    const n = await getNotices()
    notices.value = n.data
  } catch (e) { /* 拦截器已提示 */ }
})
</script>

<style scoped>
.stat-card {
  background: #fff;
  border-radius: var(--radius);
  padding: 18px;
  display: flex;
  align-items: center;
  gap: 14px;
  box-shadow: 0 1px 3px rgba(31, 45, 61, 0.06);
  margin-bottom: 16px;
}

.stat-icon {
  width: 42px;
  height: 42px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.stat-label {
  margin: 0;
  font-size: 13px;
  color: var(--c-text-sub);
}

.stat-value {
  margin: 4px 0 0;
  font-size: 24px;
  font-weight: 700;
}

.mt {
  margin-top: 4px;
}

.chart {
  display: flex;
  align-items: flex-end;
  gap: 12px;
  height: 180px;
  padding: 10px 4px 0;
}

.bar-wrap {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}

.bar {
  width: 60%;
  background: linear-gradient(180deg, #4f9c88, #2f7d6b);
  border-radius: 6px 6px 2px 2px;
  min-height: 6px;
  transition: height 0.3s ease;
}

.bar-value {
  font-size: 12px;
  color: var(--c-text-sub);
}

.bar-label {
  font-size: 12px;
  color: var(--c-text-sub);
}
</style>