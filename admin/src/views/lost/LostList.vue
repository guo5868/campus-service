<template>
  <div class="page-card">
    <div class="toolbar">
      <el-input
        v-model="query.keyword"
        placeholder="搜索标题 / 描述 / 地点"
        clearable
        style="width: 220px"
        @keyup.enter="handleSearch"
      />
      <el-select v-model="query.type" placeholder="全部类型" clearable style="width: 130px">
        <el-option label="招领" value="found" />
        <el-option value="lost" label="寻物" />
      </el-select>
      <el-select v-model="query.category" placeholder="全部分类" clearable style="width: 130px">
        <el-option v-for="c in categories" :key="c" :label="c" :value="c" />
      </el-select>
      <el-select v-model="query.status" placeholder="全部状态" clearable style="width: 130px">
        <el-option label="待认领" value="open" />
        <el-option label="已认领" value="closed" />
      </el-select>
      <el-button type="primary" @click="handleSearch">查询</el-button>
      <el-button @click="handleReset">重置</el-button>
      <div class="spacer"></div>
      <el-button type="primary" plain @click="openCreate">
        <el-icon><Plus /></el-icon>
        发布信息
      </el-button>
    </div>

    <el-table v-loading="loading" :data="rows" border stripe>
      <el-table-column label="类型" width="80">
        <template #default="{ row }">
          <el-tag :type="row.type === 'found' ? 'success' : 'warning'" effect="light" size="small">
            {{ row.type === 'found' ? '招领' : '寻物' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="title" label="标题" min-width="220" show-overflow-tooltip />
      <el-table-column prop="category" label="分类" width="90" />
      <el-table-column prop="place" label="地点" width="160" show-overflow-tooltip />
      <el-table-column label="发布人" width="110">
        <template #default="{ row }">{{ row.publisher_name || '-' }}</template>
      </el-table-column>
      <el-table-column label="联系方式" width="130">
        <template #default="{ row }">{{ row.contact || '-' }}</template>
      </el-table-column>
      <el-table-column label="状态" width="96">
        <template #default="{ row }">
          <el-tag :type="row.status === 'open' ? 'primary' : 'info'" size="small">
            {{ row.status === 'open' ? '待认领' : '已认领' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="views" label="浏览" width="70" />
      <el-table-column label="发布时间" width="140">
        <template #default="{ row }">{{ shortTime(row.created_at) }}</template>
      </el-table-column>
      <el-table-column label="操作" width="200" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" @click="openEdit(row)">编辑</el-button>
          <el-button link type="primary" @click="toggleStatus(row)">
            {{ row.status === 'open' ? '标记已认领' : '重新开放' }}
          </el-button>
          <el-button link type="danger" @click="handleDelete(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <div class="pager">
      <el-pagination
        v-model:current-page="query.page"
        v-model:page-size="query.limit"
        :page-sizes="[5, 10, 20, 50]"
        :total="total"
        layout="total, sizes, prev, pager, next, jumper"
        background
        @size-change="fetchList"
        @current-change="fetchList"
      />
    </div>

    <LostForm
      v-model:visible="dialogVisible"
      :form-data="currentRow"
      @submit="handleSave"
    />
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import LostForm from './LostForm.vue'
import { getLostItems, addLostItem, updateLostItem, changeLostStatus, deleteLostItem } from '@/api/lost'
import { shortTime } from '@/utils/format'

const categories = ['证件', '电子产品', '钥匙', '书籍', '衣物', '其他']

const loading = ref(false)
const rows = ref([])
const total = ref(0)
const dialogVisible = ref(false)
const currentRow = ref({})

const query = reactive({
  page: 1,
  limit: 10,
  keyword: '',
  type: '',
  category: '',
  status: ''
})

async function fetchList() {
  loading.value = true
  try {
    const params = { page: query.page, limit: query.limit }
    if (query.keyword) params.keyword = query.keyword
    if (query.type) params.type = query.type
    if (query.category) params.category = query.category
    if (query.status) params.status = query.status

    const res = await getLostItems(params)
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
  Object.assign(query, { page: 1, keyword: '', type: '', category: '', status: '' })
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
      await updateLostItem(form.id, form)
      ElMessage.success('修改成功')
    } else {
      await addLostItem(form)
      ElMessage.success('发布成功')
    }
    dialogVisible.value = false
    fetchList()
  } catch (e) { /* 拦截器提示 */ }
}

async function toggleStatus(row) {
  const next = row.status === 'open' ? 'closed' : 'open'
  try {
    await changeLostStatus(row.id, next)
    ElMessage.success('状态已更新')
    fetchList()
  } catch (e) { /* 拦截器提示 */ }
}

async function handleDelete(row) {
  try {
    await ElMessageBox.confirm(`确定删除「${row.title}」吗？删除后不可恢复。`, '删除确认', {
      type: 'warning',
      confirmButtonText: '确定删除',
      cancelButtonText: '取消'
    })
    await deleteLostItem(row.id)
    ElMessage.success('已删除')
    // 删掉当前页最后一条时回退一页，避免页码越界出现空列表
    if (rows.value.length === 1 && query.page > 1) query.page -= 1
    fetchList()
  } catch (e) { /* 取消或请求失败 */ }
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