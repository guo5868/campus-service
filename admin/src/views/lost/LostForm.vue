<template>
  <el-dialog
    :model-value="visible"
    :title="isEdit ? '编辑失物信息' : '发布失物信息'"
    width="560px"
    @update:model-value="$emit('update:visible', $event)"
    @closed="handleClosed"
  >
    <el-form ref="formRef" :model="form" :rules="rules" label-width="88px">
      <el-form-item label="信息类型" prop="type">
        <el-radio-group v-model="form.type">
          <el-radio value="found">我捡到了（招领）</el-radio>
          <el-radio value="lost">我丢了（寻物）</el-radio>
        </el-radio-group>
      </el-form-item>

      <el-form-item label="标题" prop="title">
        <el-input v-model="form.title" maxlength="50" show-word-limit placeholder="例如：图书馆三楼捡到一张校园卡" />
      </el-form-item>

      <el-form-item label="分类" prop="category">
        <el-select v-model="form.category" placeholder="请选择分类" style="width: 100%">
          <el-option v-for="c in categories" :key="c" :label="c" :value="c" />
        </el-select>
      </el-form-item>

      <el-form-item label="地点" prop="place">
        <el-input v-model="form.place" placeholder="例如：图书馆三楼自习区" />
      </el-form-item>

      <el-form-item label="发生时间" prop="happen_time">
        <el-date-picker
          v-model="form.happen_time"
          type="datetime"
          value-format="YYYY-MM-DD HH:mm:ss"
          placeholder="选择时间"
          style="width: 100%"
        />
      </el-form-item>

      <el-form-item label="详细描述" prop="description">
        <el-input v-model="form.description" type="textarea" :rows="3" maxlength="300" show-word-limit />
      </el-form-item>

      <el-form-item label="联系方式" prop="contact">
        <el-input v-model="form.contact" placeholder="手机号 / 微信号，对外展示会自动脱敏" />
      </el-form-item>

      <el-form-item label="图片地址">
        <el-input v-model="form.image" placeholder="可留空，或填入 /uploads/xxx.webp" />
      </el-form-item>
    </el-form>

    <template #footer>
      <el-button @click="$emit('update:visible', false)">取消</el-button>
      <el-button type="primary" :loading="submitting" @click="handleSubmit">保存</el-button>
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

const categories = ['证件', '电子产品', '钥匙', '书籍', '衣物', '其他']
const formRef = ref()
const submitting = ref(false)

const emptyForm = () => ({
  type: 'found',
  title: '',
  category: '证件',
  place: '',
  happen_time: new Date().toISOString().slice(0, 19).replace('T', ' '),
  description: '',
  contact: '',
  image: ''
})

const form = reactive(emptyForm())
const isEdit = computed(() => !!props.formData?.id)

const rules = {
  type: [{ required: true, message: '请选择类型', trigger: 'change' }],
  title: [
    { required: true, message: '请输入标题', trigger: 'blur' },
    { min: 4, max: 50, message: '标题需 4-50 字', trigger: 'blur' }
  ],
  category: [{ required: true, message: '请选择分类', trigger: 'change' }],
  place: [{ required: true, message: '请输入地点', trigger: 'blur' }],
  happen_time: [{ required: true, message: '请选择时间', trigger: 'change' }]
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
  submitting.value = true
  try {
    emit('submit', { ...form })
  } finally {
    submitting.value = false
  }
}

function handleClosed() {
  formRef.value?.resetFields()
}
</script>