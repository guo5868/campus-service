<template>
  <el-dialog
    :model-value="visible"
    :title="isEdit ? '编辑活动' : '新建活动'"
    width="600px"
    @update:model-value="$emit('update:visible', $event)"
  >
    <el-form ref="formRef" :model="form" :rules="rules" label-width="92px">
      <el-form-item label="活动名称" prop="title">
        <el-input v-model="form.title" maxlength="50" show-word-limit />
      </el-form-item>
      <el-form-item label="分类" prop="category">
        <el-select v-model="form.category" style="width: 100%">
          <el-option v-for="c in categories" :key="c" :label="c" :value="c" />
        </el-select>
      </el-form-item>
      <el-form-item label="地点" prop="place">
        <el-input v-model="form.place" placeholder="例如：图书馆报告厅" />
      </el-form-item>
      <el-form-item label="开始时间" prop="start_time">
        <el-date-picker v-model="form.start_time" type="datetime" value-format="YYYY-MM-DD HH:mm:ss" style="width: 100%" />
      </el-form-item>
      <el-form-item label="结束时间" prop="end_time">
        <el-date-picker v-model="form.end_time" type="datetime" value-format="YYYY-MM-DD HH:mm:ss" style="width: 100%" />
      </el-form-item>
      <el-form-item label="报名截止" prop="signup_deadline">
        <el-date-picker v-model="form.signup_deadline" type="datetime" value-format="YYYY-MM-DD HH:mm:ss" style="width: 100%" />
      </el-form-item>
      <el-form-item label="名额上限" prop="capacity">
        <el-input-number v-model="form.capacity" :min="1" :max="5000" style="width: 160px" />
        <span class="muted" style="margin-left: 10px">名额满后无法继续报名</span>
      </el-form-item>
      <el-form-item label="活动简介">
        <el-input v-model="form.description" type="textarea" :rows="3" maxlength="500" show-word-limit />
      </el-form-item>
      <el-form-item label="封面图">
        <el-input v-model="form.cover" placeholder="/static/images/activity-1.webp" />
      </el-form-item>
      <el-form-item label="状态">
        <el-radio-group v-model="form.status">
          <el-radio value="published">已发布</el-radio>
          <el-radio value="draft">草稿</el-radio>
          <el-radio value="finished">已结束</el-radio>
        </el-radio-group>
      </el-form-item>
    </el-form>

    <template #footer>
      <el-button @click="$emit('update:visible', false)">取消</el-button>
      <el-button type="primary" @click="handleSubmit">保存</el-button>
    </template>
  </el-dialog>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'

const props = defineProps({
  visible: { type: Boolean, default: false },
  formData: { type: Object, default: () => ({}) }
})
const emit = defineEmits(['update:visible', 'submit'])

const categories = ['讲座', '志愿', '文体', '社团']
const formRef = ref()

const emptyForm = () => ({
  title: '',
  category: '讲座',
  place: '',
  start_time: '',
  end_time: '',
  signup_deadline: '',
  capacity: 50,
  description: '',
  cover: '',
  status: 'published'
})

const form = reactive(emptyForm())
const isEdit = computed(() => !!props.formData?.id)

const rules = {
  title: [
    { required: true, message: '请输入活动名称', trigger: 'blur' },
    { min: 4, max: 50, message: '名称需 4-50 字', trigger: 'blur' }
  ],
  place: [{ required: true, message: '请输入地点', trigger: 'blur' }],
  start_time: [{ required: true, message: '请选择开始时间', trigger: 'change' }],
  end_time: [{ required: true, message: '请选择结束时间', trigger: 'change' }],
  signup_deadline: [{ required: true, message: '请选择报名截止时间', trigger: 'change' }]
}

watch(
  () => props.visible,
  (val) => {
    if (val) {
      Object.assign(form, emptyForm(), props.formData || {})
      formRef.value?.clearValidate()
    }
  }
)

async function handleSubmit() {
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) {
    ElMessage.warning('请先补全标红的必填项')
    return
  }
  if (form.end_time < form.start_time) {
    ElMessage.warning('结束时间不能早于开始时间')
    return
  }
  emit('submit', { ...form })
}
</script>