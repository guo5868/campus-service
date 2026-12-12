<script>
export default {
  onLaunch() {
    console.log('[校园服务站] 应用启动')
    // 首次启动写入班级默认值，课表页直接可用
    if (!uni.getStorageSync('class_name')) {
      uni.setStorageSync('class_name', '数字媒体技术2401')
    }
  },
  onShow() {
    console.log('[校园服务站] 显示')
  }
}
</script>

<style>
/* 全局样式：统一底色与文字色，页面内只用 rpx */
page {
  background-color: #f5f7fa;
  color: #1f2d3d;
  font-size: 28rpx;
  font-family: -apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif;
}

.card {
  background: #ffffff;
  border-radius: 20rpx;
  padding: 28rpx;
  margin: 20rpx 24rpx;
  box-shadow: 0 4rpx 16rpx rgba(31, 45, 61, 0.05);
}

.row {
  display: flex;
  align-items: center;
}

.between {
  justify-content: space-between;
}

.muted {
  color: #8a97a8;
  font-size: 24rpx;
}

.tag {
  font-size: 22rpx;
  padding: 4rpx 14rpx;
  border-radius: 999rpx;
  background: #e8f3f0;
  color: #2f7d6b;
}

.btn-primary {
  background: #2f7d6b;
  color: #ffffff;
  border-radius: 999rpx;
  font-size: 30rpx;
}

.btn-ghost {
  background: #e8f3f0;
  color: #2f7d6b;
  border-radius: 999rpx;
  font-size: 30rpx;
}

.empty {
  padding: 80rpx 0;
  text-align: center;
  color: #a5b0bf;
  font-size: 26rpx;
}

/* AI 生成素材标识：合规要求，必须可见 */
.ai-badge {
  position: absolute;
  right: 12rpx;
  bottom: 12rpx;
  background: rgba(0, 0, 0, 0.45);
  color: #ffffff;
  font-size: 20rpx;
  padding: 4rpx 12rpx;
  border-radius: 8rpx;
}
</style>