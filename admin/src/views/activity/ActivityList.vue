<template>
  <div class="page-card">
    <div class="toolbar">
      <el-input v-model="query.keyword" placeholder="搜索活动名称 / 地点" clearable style="width: 230px" @keyup.enter="handleSearch" />
      <el-select v-model="query.category" placeholder="全部分类" clearable style="width: 130px">
        <el-option v-for="c in categories" :key="c" :label="c" :value="c" />
      </el-select>
      <el-select v-model="query.status" placeholder="全部状态" clearable style="width: 130px">
        <el-option label="已发布" value="published" />
        <el-option label="草稿" value="draft" />
        <el-option label="已结束" value="finished" />
      </el-select>
      <el-button type="primary" @click="handleSearch">查询</el-button>
      <el-button @click="handleReset">重置</el-button>
      <div class="spacer"></div>
      <el-button type="primary" plain @click="openCreate">
        <el-icon><Plus /></el-icon>
        新建活动
      </el-button>
    </div>

    <el-table v-loading="loading" :data="rows" border stripe>
      <el-table-column prop="title" label="活动名称" min-width="240" show-overflow-tooltip />
      <el-table-column prop="category" label="分类" width="86" />
      <el-table-column prop="place" label="地点" width="150" show-overflow-tooltip />
      <el-table-column label="活动时间" width="160">
        <template #default="{ row }">{{ shortTime(row.start_time) }}</template>
      </el-table-column>
      <el-table-column label="报名情况" width="150">
        <template #default="{ row }">
          <el-progress
            :percentage="Math.round((row.signed_count / row.capacity) * 100)"
            :stroke-width="8"
            :show-text="false"
            :color="row.remain === 0 ? '#d9534f' : '#2f7d6b'"
          />
          <span class="muted">{{ row.signed_count }} / {{ row.capacity }}（余 {{ row.remain }}）</span>
        </template>
      </el-table-column>
      <el-table-column label="状态" width="90">
        <template #default="{ row }">
          <el-tag :type="statusType(row.status)" size="small">{{ statusText(row.status) }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="220" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" @click="openSignups(row)">报名名单</el-button>
          <el-button link type="primary" @click="openEdit(row)">编辑</el-button>
          <el-button link type="danger" @click="handleDelete(row)">删除</el-button>
        </template>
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

    <ActivityForm v-model:visible="dialogVisible" :form-data="currentRow" @submit="handleSave" />

    <el-dialog v-model="signupVisible" title="报名名单" width="640px">
      <el-table :data="signups" border size="small">
        <el-table-column prop="student_no" label="学号" width="120" />
        <el-table-column prop="name" label="姓名" width="100" />
        <el-table-column prop="college" label="学院" min-width="150" />
        <el-table-column label="报名时间" width="140">
          <template #default="{ row }">{{ shortTime(row.created_at) }}</template>
        </el-table-column>
      </el-table>
      <el-empty v-if="!signups.length" description="暂时还没有人报名" :image-size="70" />
    </el-dialog>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import ActivityForm from './ActivityForm.vue'
import {
  getActivities, addActivity, updateActivity, deleteActivity, getActivitySignups
} from '@/api/activity'
import { shortTime } from '@/utils/format'

const categories = ['讲座', '志愿', '文体', '社团']

const loading = ref(false)
const rows = ref([])
const total = ref(0)
const dialogVisible = ref(false)
const currentRow = ref({})
const signupVisible = ref(false)
const signups = ref([])

const query = reactive({ page: 1, limit: 10, keyword: '', category: '', status: '' })

const statusText = (s) => ({ published: '已发布', draft: '草稿', finished: '已结束' }[s] || s)
const statusType = (s) => ({ published: 'success', draft: 'info', finished: 'warning' }[s] || '')

async function fetchList() {
  loading.value = true
  try {
    const params = { page: query.page, limit: query.limit }
    if (query.keyword) params.keyword = query.keyword
    if (query.category) params.category = query.category
    if (query.status) params.status = query.status
    const res = await getActivities(params)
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
  Object.assign(query, { page: 1, keyword: '', category: '', status: '' })
  fetchList()
}

function openCreate() {
  currentRow.value = {}
  dialogVisible.value = true
}

function openEdit(row) {
  currentRow.value = { ...row }
  dialogVisible.value = true
}

async function handleSave(form) {
  try {
    if (form.id) {
      await updateActivity(form.id, form)
      ElMessage.success('修改成功')
    } else {
      await addActivity(form)
      ElMessage.success('活动创建成功')
    }
    dialogVisible.value = false
    fetchList()
  } catch (e) { /* 拦截器提示 */ }
}

async function openSignups(row) {
  try {
    const res = await getActivitySignups(row.id)
    signups.value = res.data
    signupVisible.value = true
  } catch (e) { /* 拦截器提示 */ }
}

async function handleDelete(row) {
  try {
    await ElMessageBox.confirm(`确定删除「${row.title}」吗？报名记录会一并删除。`, '删除确认', { type: 'warning' })
    await deleteActivity(row.id)
    ElMessage.success('已删除')
    if (rows.value.length === 1 && query.page > 1) query.page -= 1
    fetchList()
  } catch (e) { /* 取消 */ }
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