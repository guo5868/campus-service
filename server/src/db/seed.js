/**
 * 种子数据：演示用的账号、失物信息、活动、课表、通知
 * 用法：npm run db:seed（会先清空业务表）
 * 演示账号：管理员 admin/123456，学生 20240101/123456
 */
require('dotenv').config();
const bcrypt = require('bcryptjs');
const db = require('./index');

const pad = (n) => String(n).padStart(2, '0');
const fmt = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
const dayOffset = (n) => fmt(new Date(Date.now() + n * 86400000));

async function seed() {
  // 清空（顺序：先子表后父表）
  await db.run('DELETE FROM signups');
  await db.run('DELETE FROM lost_items');
  await db.run('DELETE FROM activities');
  await db.run('DELETE FROM courses');
  await db.run('DELETE FROM notices');
  await db.run('DELETE FROM users');

  const hash = await bcrypt.hash('123456', 10);

  // ---- 用户 ----
  const adminId = (await db.run(
    `INSERT INTO users (student_no, name, password_hash, role, phone, college, status, created_at)
     VALUES (?, ?, ?, 'admin', ?, ?, 1, ?)`,
    ['admin', '李老师', hash, '13900001111', '学生工作处', dayOffset(-100)]
  )).insertId;

  const students = [
    ['20240101', '张小明', '13812341234', '数字媒体技术2401'],
    ['20240102', '陈雨欣', '13822342345', '数字媒体技术2401'],
    ['20240103', '王浩然', '13832343456', '计算机科学2402'],
    ['20240104', '林小满', '13842344567', '数字媒体技术2401']
  ];
  const studentIds = [];
  for (const [no, name, phone, college] of students) {
    const id = (await db.run(
      `INSERT INTO users (student_no, name, password_hash, role, phone, college, status, created_at)
       VALUES (?, ?, ?, 'student', ?, ?, 1, ?)`,
      [no, name, hash, phone, college, dayOffset(-30)]
    )).insertId;
    studentIds.push(id);
  }

  // ---- 失物招领 ----
  const items = [
    [0, 'found', '在图书馆三楼捡到一张校园卡', '证件', '图书馆三楼自习区', dayOffset(-1), '卡面姓名为陈同学，已交至图书馆服务台，可凭学号领取。', '13812341234', 'open'],
    [1, 'found', '一食堂门口捡到黑色雨伞', '其他', '第一食堂东门', dayOffset(-2), '长柄黑伞，伞柄有磨损痕迹，已放在一食堂门口值班室。', '13822342345', 'open'],
    [2, 'lost', '丢失一副白色蓝牙耳机', '电子产品', '教学楼A栋 305', dayOffset(-1), '白色充电盒，盒盖内侧贴有一张蓝色贴纸，里面耳机为入耳式。', '13832343456', 'open'],
    [3, 'found', '操场看台捡到钥匙一串', '钥匙', '田径场东侧看台', dayOffset(-3), '共三把钥匙，挂着一个橙色卡通挂件。', '13812341234', 'open'],
    [0, 'lost', '丢失《高等数学》上册教材', '书籍', '教学楼B栋 202', dayOffset(-4), '书内扉页写了名字和班级，有较多笔记。', '13812341234', 'closed'],
    [1, 'found', '教学楼捡到学生证', '证件', '教学楼B栋一层大厅', dayOffset(-5), '2024级学生证，已放在宿管阿姨处。', '13822342345', 'closed'],
    [2, 'lost', '丢失黑色保温杯', '其他', '体育馆羽毛球场', dayOffset(-6), '杯身有轻微掉漆，杯盖为按压式。', '13832343456', 'open'],
    [3, 'found', '机房捡到U盘一个', '电子产品', '信息楼 402 机房', dayOffset(-7), '银色金属外壳，容量标识 64G。', '13842344567', 'open'],
    [0, 'found', '宿舍楼下捡到耳机充电线', '电子产品', '3号宿舍楼下', dayOffset(-8), 'Type-C 接口，白色。', '13812341234', 'open'],
    [1, 'lost', '丢失粉色卡套（内含饭卡）', '证件', '第二食堂二楼', dayOffset(-9), '卡套上有一个小熊图案，饭卡余额不多但补办麻烦，谢谢帮忙。', '13822342345', 'open'],
    [2, 'found', '篮球场捡到运动手环', '电子产品', '东区篮球场', dayOffset(-10), '黑色表带，屏幕有细微划痕。', '13832343456', 'open'],
    [3, 'lost', '丢失一把蓝色折叠伞', '其他', '实验楼门口', dayOffset(-11), '伞面印有白色小碎花，伞骨有一根略弯。', '13842344567', 'open']
  ];
  for (const [idx, type, title, cat, place, time, desc, contact, status] of items) {
    await db.run(
      `INSERT INTO lost_items (user_id, type, title, category, place, happen_time, description, contact, image, status, views, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [studentIds[idx], type, title, cat, place, time, desc, contact, '', status, Math.floor(Math.random() * 60) + 5, time, time]
    );
  }

  // ---- 活动 ----
  const activities = [
    ['校园网络安全讲座：从一次钓鱼邮件说起', '/static/images/activity-1.webp', '讲座', '图书馆报告厅', dayOffset(2), dayOffset(2), dayOffset(1), 120, '结合真实案例讲解钓鱼邮件、弱口令与公共 WiFi 风险，现场演示攻击与防护过程。', 'published'],
    ['周末图书馆整理志愿服务', '/static/images/activity-2.webp', '志愿', '图书馆一楼大厅集合', dayOffset(3), dayOffset(3), dayOffset(2), 30, '协助馆员完成书架整理与图书归位，志愿时长 4 小时，可开具证明。', 'published'],
    ['春季校园定向越野赛', '/static/images/activity-3.webp', '文体', '田径场起点', dayOffset(5), dayOffset(5), dayOffset(3), 200, '四人一组，按地图完成 8 个打卡点，前三名有奖品。', 'published'],
    ['AIGC 工具分享会：我如何用 AI 写作业', '/static/images/activity-4.webp', '社团', '信息楼 305', dayOffset(7), dayOffset(7), dayOffset(4), 60, '分享提示词技巧、常见踩坑与合规边界，欢迎带着自己的作品来。', 'published'],
    ['心理健康工作坊：和焦虑做朋友', '/static/images/activity-5.webp', '讲座', '学生活动中心 201', dayOffset(9), dayOffset(9), dayOffset(6), 40, '通过团体互动认识情绪，学习简单可用的放松方法，需提前报名。', 'published'],
    ['毕业生旧书漂流市集', '/static/images/activity-6.webp', '文体', '中心广场', dayOffset(-5), dayOffset(-5), dayOffset(-8), 100, '毕业生捐赠教材与参考书，学生凭校园卡免费领取。', 'finished']
  ];
  const actIds = [];
  for (const [title, cover, cat, place, start, end, deadline, cap, desc, status] of activities) {
    const id = (await db.run(
      `INSERT INTO activities (title, cover, category, place, start_time, end_time, signup_deadline, capacity, description, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [title, cover, cat, place, start, end, deadline, cap, desc, status, dayOffset(-3)]
    )).insertId;
    actIds.push(id);
  }

  // ---- 报名记录（让列表有真实人数） ----
  const signupPlan = [
    [0, 0], [0, 1], [0, 2], [1, 0], [1, 3], [2, 1], [3, 0], [3, 2], [3, 3]
  ];
  for (const [actIdx, stuIdx] of signupPlan) {
    await db.run(
      `INSERT INTO signups (activity_id, user_id, remark, status, created_at)
       VALUES (?, ?, ?, 'signed', ?)`,
      [actIds[actIdx], studentIds[stuIdx], '', dayOffset(-2)]
    );
  }

  // ---- 课表（数字媒体技术2401，第 1-18 周） ----
  const courses = [
    ['数字媒体技术2401', '网页前端技术', '李老师', '信息楼 305', 1, 1, 2, 1, 18],
    ['数字媒体技术2401', '数据结构', '王老师', '信息楼 402', 1, 3, 4, 1, 18],
    ['数字媒体技术2401', '三维建模基础', '陈老师', '实验楼 201', 2, 1, 2, 1, 16],
    ['数字媒体技术2401', '大学英语', '张老师', '教学楼B 202', 2, 5, 6, 1, 18],
    ['数字媒体技术2401', '数字图像处理', '刘老师', '实验楼 305', 3, 3, 4, 1, 14],
    ['数字媒体技术2401', '体育', '赵老师', '田径场', 3, 7, 8, 1, 18],
    ['数字媒体技术2401', '网页前端技术', '李老师', '信息楼 305', 4, 1, 2, 1, 18],
    ['数字媒体技术2401', '影视后期', '周老师', '实验楼 402', 4, 5, 6, 8, 18],
    ['数字媒体技术2401', '数据结构', '王老师', '信息楼 402', 5, 3, 4, 1, 18],
    ['数字媒体技术2401', '思想道德与法治', '孙老师', '教学楼A 108', 5, 7, 8, 1, 18]
  ];
  for (const c of courses) {
    await db.run(
      `INSERT INTO courses (class_name, course_name, teacher, place, weekday, section_start, section_end, week_start, week_end)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      c
    );
  }

  // ---- 通知 ----
  const notices = [
    ['失物招领处搬迁通知', '失物招领处已由图书馆一楼搬迁至学生事务大厅 3 号窗口，工作日 8:30-17:30 可办理认领。', 'system'],
    ['网络安全讲座报名开启', '本周四晚 19:00 图书馆报告厅，名额 120 人，报名从速。', 'activity'],
    ['校园卡挂失提醒', '近期校园卡丢失较多，请同学们及时在“校园服务”中挂失，避免被他人消费。', 'lost']
  ];
  for (const [title, content, type] of notices) {
    await db.run(
      'INSERT INTO notices (title, content, type, created_at) VALUES (?, ?, ?, ?)',
      [title, content, type, dayOffset(-1)]
    );
  }

  console.log('[db:seed] 种子数据写入完成');
  console.log('  管理员：admin / 123456');
  console.log('  学生：20240101 / 123456');
  console.log(`  失物 ${items.length} 条，活动 ${activities.length} 条，课表 ${courses.length} 条`);
}

seed().catch((e) => {
  console.error('[db:seed] 失败：', e.message);
  process.exit(1);
});