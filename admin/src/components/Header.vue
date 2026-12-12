<template>
  <header class="header">
    <div class="left">
      <el-icon class="toggle" @click="$emit('toggle')">
        <component :is="collapse ? 'Expand' : 'Fold'" />
      </el-icon>
      <el-breadcrumb separator="/">
        <el-breadcrumb-item>首页</el-breadcrumb-item>
        <el-breadcrumb-item v-if="currentTitle">{{ currentTitle }}</el-breadcrumb-item>
      </el-breadcrumb>
    </div>

    <div class="right">
      <el-tag type="success" effect="plain" size="small">管理员</el-tag>
      <el-dropdown @command="handleCommand">
        <span class="user">
          <el-avatar :size="30" class="avatar">{{ initial }}</el-avatar>
          <span class="name">{{ userStore.displayName }}</span>
          <el-icon><ArrowDown /></el-icon>
        </span>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item command="profile">个人信息</el-dropdown-item>
            <el-dropdown-item command="logout" divided>退出登录</el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
    </div>
  </header>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useUserStore } from '@/store/user'

defineProps({
  collapse: { type: Boolean, default: false }
})
defineEmits(['toggle'])

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

const currentTitle = computed(() => route.meta?.title || '')
const initial = computed(() => (userStore.userInfo?.name || '管').slice(0, 1))

async function handleCommand(command) {
  if (command === 'logout') {
    try {
      await ElMessageBox.confirm('确定要退出登录吗？', '提示', { type: 'warning' })
      userStore.logout()
      router.replace('/login')
      ElMessage.success('已退出登录')
    } catch (e) { /* 取消则不做处理 */ }
  } else if (command === 'profile') {
    ElMessage.info(`学号/账号：${userStore.userInfo?.student_no || '-'}　角色：管理员`)
  }
}
</script>

<style scoped>
.header {
  height: 60px;
  background: #fff;
  border-bottom: 1px solid var(--c-border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 20px;
  flex-shrink: 0;
}

.left,
.right {
  display: flex;
  align-items: center;
  gap: 12px;
}

.toggle {
  font-size: 18px;
  cursor: pointer;
  color: var(--c-text-sub);
}

.user {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  outline: none;
}

.avatar {
  background: var(--c-primary);
  color: #fff;
  font-size: 13px;
}

.name {
  font-size: 14px;
}
</style>