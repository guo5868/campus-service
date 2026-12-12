<template>
  <aside class="sidebar" :class="{ collapsed: collapse }">
    <div class="brand">
      <div class="logo">校</div>
      <div v-show="!collapse" class="brand-text">
        <strong>校园服务</strong>
        <span>管理后台</span>
      </div>
    </div>

    <el-menu
      :default-active="activePath"
      :collapse="collapse"
      :collapse-transition="false"
      router
      class="menu"
      background-color="transparent"
      text-color="#cfd8e3"
      active-text-color="#ffffff"
    >
      <el-menu-item v-for="item in menus" :key="item.path" :index="item.path">
        <el-icon><component :is="item.icon" /></el-icon>
        <template #title>{{ item.title }}</template>
      </el-menu-item>
    </el-menu>

    <div v-show="!collapse" class="sidebar-foot muted">
      <span>v1.0.0</span>
      <span>课程综合大作业</span>
    </div>
  </aside>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'

defineProps({
  collapse: { type: Boolean, default: false }
})

const route = useRoute()

// 菜单由路由表推导，新增页面时不用两处改
const menus = computed(() => {
  const layoutRoute = route.matched.find((r) => r.path === '/')
  return (layoutRoute?.children || []).map((child) => ({
    path: `/${child.path}`,
    title: child.meta?.title,
    icon: child.meta?.icon
  }))
})

const activePath = computed(() => route.path)
</script>

<style scoped>
.sidebar {
  width: 210px;
  height: 100vh;
  background: #1f2d3d;
  display: flex;
  flex-direction: column;
  transition: width 0.2s ease;
  flex-shrink: 0;
}

.sidebar.collapsed {
  width: 64px;
}

.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  height: 60px;
  padding: 0 16px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
}

.logo {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  background: var(--c-primary);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
  flex-shrink: 0;
}

.brand-text {
  display: flex;
  flex-direction: column;
  line-height: 1.3;
  color: #fff;
}

.brand-text span {
  font-size: 12px;
  color: #8fa3b8;
}

.menu {
  flex: 1;
  border-right: none;
  padding-top: 8px;
}

.menu :deep(.el-menu-item.is-active) {
  background: var(--c-primary) !important;
  border-radius: 8px;
  margin: 0 8px;
}

.menu :deep(.el-menu-item) {
  margin: 2px 8px;
  border-radius: 8px;
  height: 44px;
}

.sidebar-foot {
  padding: 12px 16px;
  display: flex;
  justify-content: space-between;
  border-top: 1px solid rgba(255, 255, 255, 0.06);
}
</style>