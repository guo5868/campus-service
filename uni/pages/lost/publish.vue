<template>
  <view class="page">
    <view class="card">
      <view class="field">
        <text class="label">信息类型</text>
        <view class="types">
          <view
            v-for="t in types"
            :key="t.value"
            class="type-item"
            :class="{ active: form.type === t.value }"
            @click="form.type = t.value"
          >
            {{ t.label }}
          </view>
        </view>
      </view>

      <view class="field column">
        <text class="label">标题</text>
        <input v-model="form.title" class="input" maxlength="50" placeholder="一句话说清什么东西、在哪" />
      </view>

      <view class="field column">
        <text class="label">分类</text>
        <picker :range="CATEGORIES" @change="onCategoryChange">
          <view class="picker">{{ form.category }}</view>
        </picker>
      </view>

      <view class="field column">
        <text class="label">地点</text>
        <input v-model="form.place" class="input" placeholder="例如：图书馆三楼自习区" />
      </view>

      <view class="field column">
        <text class="label">时间</text>
        <picker mode="date" :value="form.happen_time" @change="onDateChange">
          <view class="picker">{{ form.happen_time }}</view>
        </picker>
      </view>

      <view class="field column">
        <text class="label">详细描述</text>
        <textarea v-model="form.description" class="textarea" maxlength="300" placeholder="颜色、特征、里面有什么，写得越详细越容易被认出来" />
      </view>

      <view class="field column">
        <text class="label">联系方式</text>
        <input v-model="form.contact" class="input" placeholder="手机号或微信号（对外会脱敏显示）" />
      </view>
    </view>

    <view class="tips muted">
      提醒：请不要发布与失物无关的信息；联系方式将由平台脱敏展示，避免被批量采集。
    </view>

    <button class="btn-primary submit" :loading="submitting" @click="handleSubmit">发布</button>
  </view>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { post } from '@/utils/request'
import { CATEGORIES } from '@/common/utils'

const types = [
  { label: '我捡到了', value: 'found' },
  { label: '我丢了', value: 'lost' }
]

const today = new Date().toISOString().slice(0, 10)
const submitting = ref(false)

const form = reactive({
  type: 'found',
  title: '',
  category: '证件',
  place: '',
  happen_time: today,
  description: '',
  contact: ''
})

function onCategoryChange(e) {
  form.category = CATEGORIES[Number(e.detail.value)]
}

function onDateChange(e) {
  form.happen_time = e.detail.value
}

function validate() {
  if (!form.title || form.title.trim().length < 4) {
    uni.showToast({ title: '标题至少 4 个字', icon: 'none' })
    return false
  }
  if (!form.place.trim()) {
    uni.showToast({ title: '请填写地点', icon: 'none' })
    return false
  }
  if (form.contact && !/^1\d{10}$/.test(form.contact) && form.contact.length < 3) {
    uni.showToast({ title: '联系方式格式不正确', icon: 'none' })
    return false
  }
  return true
}

async function handleSubmit() {
  if (!uni.getStorageSync('token')) {
    uni.navigateTo({ url: '/pages/login/login' })
    return
  }
  if (!validate()) return

  submitting.value = true
  try {
    await post('/lost-items', { ...form })
    uni.showToast({ title: '发布成功', icon: 'success' })
    setTimeout(() => uni.navigateBack(), 700)
  } catch (e) { /* 已统一提示 */ } finally {
    submitting.value = false
  }
}
</script>

<style scoped>
.page {
  padding-bottom: 60rpx;
}

.field {
  display: flex;
  align-items: center;
  padding: 22rpx 0;
  border-bottom: 1rpx solid #f2f5f8;
}

.field.column {
  flex-direction: column;
  align-items: flex-start;
  gap: 14rpx;
}

.field:last-child {
  border-bottom: none;
}

.label {
  width: 160rpx;
  font-size: 26rpx;
  color: #8a97a8;
  flex-shrink: 0;
}

.types {
  display: flex;
  gap: 16rpx;
}

.type-item {
  font-size: 26rpx;
  padding: 12rpx 28rpx;
  border-radius: 999rpx;
  background: #f2f5f8;
  color: #5d6b7a;
}

.type-item.active {
  background: #2f7d6b;
  color: #fff;
}

.input,
.picker,
.textarea {
  width: 100%;
  background: #f7f9fb;
  border-radius: 12rpx;
  padding: 18rpx 20rpx;
  font-size: 27rpx;
  box-sizing: border-box;
}

.textarea {
  height: 180rpx;
}

.tips {
  margin: 10rpx 32rpx 20rpx;
  line-height: 1.7;
  font-size: 22rpx;
}

.submit {
  margin: 20rpx 24rpx;
  height: 88rpx;
  line-height: 88rpx;
  border: none;
}
</style>