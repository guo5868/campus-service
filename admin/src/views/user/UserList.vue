<template>
  <div class="page-card">
    <div class="toolbar">
      <el-input v-model="query.keyword" placeholder="搜索学号 / 姓名" clearable style="width: 220px" @keyup.enter="handleSearch" />
      <el-select v-model="query.role" placeholder="全部角色" clearable style="width: 130px">
        <el-option label="学生" value="student" />
        <el-option label="管理员" value="admin" />
      </el-select>
      <el-button type="primary" @click="handleSearch">查询</el-button>
      <el-button @click="handleReset">重置</el-button>
      <div class="spacer"></div>
      <span class="muted">手机号在接口层已脱敏，管理端也不显示完整号码</span>
    </div>

    <el-table v-loading="loading" :data="rows" border stripe>
      <el-table-column prop="student_no" label="学号 / 账号" width="130" />
      <el-table-column prop="name" label="姓名" width="110" />
      <el-table-column label="角色" width="100">
        <template #default="{ row }">
          <el-tag :type="row.role === 'admin' ? 'warning' : 'info'" size="small">
            {{ row.role === 'admin' ? '管理员' : '学生' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="college" label="学院" min-width="170" />
      <el-table-column prop="phone" label="手机号（脱敏）" width="150" />
      <el-table-column label="状态" width="110">
        <template #default="{ row }">
          <el-switch
            :model-value="row.status === 1"
            :disabled="row.role === 'admin'"
            @change="(val) => toggleStatus(row, val)"
          />
        </template>
      </el-table-column>
      <el-table-column label="注册时间" width="140">
        <template #default="{ row }">{{ shortTime(row.created_at) }}</template>
      </el-table-column>
    </el-table>

    <div class="pager">
      <el-pagination
        v-model:current-page="query.page"
        v-model:page-size="query.limit"
        :page-sizes="[5, 10, 20]"
        :total="total"
        layout="total, sizes, prev, pager, next"
        background
        @size-change="fetchList"
        @current-change="fetchList"
      />
    </div>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { getUsers, changeUserStatus } from '@/api/system'
import { shortTime } from '@/utils/format'

const loading = ref(false)
const rows = ref([])
const total = ref(0)
const query = reactive({ page: 1, limit: 10, keyword: '', role: '' })

async function fetchList() {
  loading.value = true
  try {
    const params = { page: query.page, limit: query.limit }
    if (query.keyword) params.keyword = query.keyword
    if (query.role) params.role = query.role
    const res = await getUsers(params)
    rows.value = res.data
    total.value = res.total || 0
  } catch (e) { /* 拦截器提示 */ } finally {
    loading.value = false
  }
}

function handleSearch() {
  query.page = 1
  fetchList()
}

function handleReset() {
  Object.assign(query, { page: 1, keyword: '', role: '' })
  fetchList()
}

async function toggleStatus(row, val) {
  const status = val ? 1 : 0
  try {
    await changeUserStatus(row.id, status)
    ElMessage.success(status === 1 ? '账号已启用' : '账号已禁用')
    fetchList()
  } catch (e) { fetchList() }
}

onMounted(fetchList)
</script>

<style scoped>
.pager {
  display: flex;
  justify-content: flex-end;
  margin-top: 16px;
}
</style>