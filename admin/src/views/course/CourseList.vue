<template>
  <div class="page-card">
    <div class="toolbar">
      <el-select v-model="className" placeholder="选择班级" style="width: 200px" @change="fetchList">
        <el-option v-for="c in classes" :key="c" :label="c" :value="c" />
      </el-select>
      <el-input-number v-model="week" :min="1" :max="20" @change="fetchList" />
      <span class="muted">第 {{ week }} 周</span>
      <div class="spacer"></div>
      <el-button type="primary" plain @click="dialogVisible = true">
        <el-icon><Plus /></el-icon>
        添加课程
      </el-button>
    </div>

    <el-table v-loading="loading" :data="rows" border stripe>
      <el-table-column label="星期" width="90">
        <template #default="{ row }">{{ weekdayText(row.weekday) }}</template>
      </el-table-column>
      <el-table-column label="节次" width="110">
        <template #default="{ row }">{{ sectionText(row.section_start, row.section_end) }}</template>
      </el-table-column>
      <el-table-column prop="course_name" label="课程" min-width="180" />
      <el-table-column prop="teacher" label="教师" width="110" />
      <el-table-column prop="place" label="地点" width="150" />
      <el-table-column label="周次" width="120">
        <template #default="{ row }">第 {{ row.week_start }}-{{ row.week_end }} 周</template>
      </el-table-column>
      <el-table-column label="操作" width="140" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" @click="openEdit(row)">编辑</el-button>
          <el-button link type="danger" @click="handleDelete(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-dialog v-model="dialogVisible" :title="form.id ? '编辑课程' : '添加课程'" width="540px" @closed="resetForm">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="80px">
        <el-form-item label="班级" prop="class_name">
          <el-input v-model="form.class_name" placeholder="例如：数字媒体技术2401" />
        </el-form-item>
        <el-form-item label="课程名" prop="course_name">
          <el-input v-model="form.course_name" />
        </el-form-item>
        <el-form-item label="教师">
          <el-input v-model="form.teacher" />
        </el-form-item>
        <el-form-item label="地点">
          <el-input v-model="form.place" />
        </el-form-item>
        <el-form-item label="星期" prop="weekday">
          <el-select v-model="form.weekday" style="width: 140px">
            <el-option v-for="d in 7" :key="d" :label="weekdayText(d)" :value="d" />
          </el-select>
        </el-form-item>
        <el-form-item label="节次" prop="section_start">
          <el-input-number v-model="form.section_start" :min="1" :max="12" />
          <span style="margin: 0 8px">至</span>
          <el-input-number v-model="form.section_end" :min="1" :max="12" />
        </el-form-item>
        <el-form-item label="周次">
          <el-input-number v-model="form.week_start" :min="1" :max="20" />
          <span style="margin: 0 8px">至</span>
          <el-input-number v-model="form.week_end" :min="1" :max="20" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSave">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getCourses, getClasses, addCourse, updateCourse, deleteCourse } from '@/api/system'
import { weekdayText, sectionText } from '@/utils/format'

const loading = ref(false)
const rows = ref([])
const classes = ref([])
const className = ref('数字媒体技术2401')
const week = ref(12)
const dialogVisible = ref(false)
const formRef = ref()

const emptyForm = () => ({
  id: null, class_name: '', course_name: '', teacher: '', place: '',
  weekday: 1, section_start: 1, section_end: 2, week_start: 1, week_end: 18
})
const form = reactive(emptyForm())

const rules = {
  class_name: [{ required: true, message: '请输入班级', trigger: 'blur' }],
  course_name: [{ required: true, message: '请输入课程名', trigger: 'blur' }],
  weekday: [{ required: true, message: '请选择星期', trigger: 'change' }],
  section_start: [{ required: true, message: '请填写节次', trigger: 'change' }]
}

async function fetchList() {
  loading.value = true
  try {
    const res = await getCourses({ class_name: className.value, week: week.value })
    rows.value = res.data
  } catch (e) { /* 拦截器提示 */ } finally {
    loading.value = false
  }
}

async function fetchClasses() {
  try {
    const res = await getClasses()
    classes.value = res.data
    if (!classes.value.includes(className.value) && classes.value.length) {
      className.value = classes.value[0]
    }
    fetchList()
  } catch (e) { /* 拦截器提示 */ }
}

function openEdit(row) {
  Object.assign(form, row)
  dialogVisible.value = true
}

function resetForm() {
  Object.assign(form, emptyForm())
  formRef.value?.clearValidate()
}

async function handleSave() {
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return
  try {
    if (form.id) {
      await updateCourse(form.id, form)
      ElMessage.success('修改成功')
    } else {
      await addCourse(form)
      ElMessage.success('添加成功')
    }
    dialogVisible.value = false
    fetchClasses()
  } catch (e) { /* 拦截器提示 */ }
}

async function handleDelete(row) {
  try {
    await ElMessageBox.confirm(`确定删除「${row.course_name}」吗？`, '删除确认', { type: 'warning' })
    await deleteCourse(row.id)
    ElMessage.success('已删除')
    fetchList()
  } catch (e) { /* 取消 */ }
}

onMounted(fetchClasses)
</script>