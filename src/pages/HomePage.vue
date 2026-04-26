<template>
  <div class="home-page">
    <AppHeader />

    <section id="home" class="hero-section">
      <div class="container">
        <div class="hero-content">
          <h1 class="hero-title">连接智慧，共创未来</h1>
          <p class="hero-description">
            Brillian World 致力于为企业提供创新的数字化解决方案，
            帮助您在竞争激烈的市场中脱颖而出。我们专注于技术创新和服务卓越，
            与您携手共创美好未来。
          </p>
          <div class="hero-actions">
            <router-link to="/register" class="btn btn-primary btn-lg">立即开始</router-link>
            <a href="#services" class="btn btn-outline btn-lg">了解更多</a>
          </div>
        </div>
        <div class="hero-visual">
          <div class="hero-card">
            <div class="hero-card-icon">🚀</div>
            <h3>快速部署</h3>
            <p>高效的项目交付能力</p>
          </div>
          <div class="hero-card">
            <div class="hero-card-icon">💡</div>
            <h3>智能创新</h3>
            <p>领先的技术解决方案</p>
          </div>
          <div class="hero-card">
            <div class="hero-card-icon">🤝</div>
            <h3>值得信赖</h3>
            <p>专业的服务团队</p>
          </div>
        </div>
      </div>
    </section>

    <section id="about" class="about-section">
      <div class="container">
        <div class="section-header">
          <h2 class="section-title">关于我们</h2>
          <p class="section-subtitle">了解我们的故事和使命</p>
        </div>
        <div class="about-content">
          <div class="about-text">
            <p>
              Brillian World 成立于2010年，是一家专注于企业数字化转型的科技公司。
              我们拥有一支由资深技术专家和行业顾问组成的专业团队，致力于为客户提供
              全方位的数字化解决方案。
            </p>
            <p>
              我们的核心价值观包括：创新、协作、责任和卓越。我们相信通过技术创新
              和优质服务，能够为客户创造更大的商业价值。
            </p>
            <div class="about-stats">
              <div class="stat-item">
                <div class="stat-number">500+</div>
                <div class="stat-label">企业客户</div>
              </div>
              <div class="stat-item">
                <div class="stat-number">98%</div>
                <div class="stat-label">客户满意度</div>
              </div>
              <div class="stat-item">
                <div class="stat-number">15+</div>
                <div class="stat-label">年行业经验</div>
              </div>
            </div>
          </div>
          <div class="about-image">
            <img src="../assets/hero.png" alt="About Us" />
          </div>
        </div>
      </div>
    </section>

    <section id="services" class="services-section">
      <div class="container">
        <div class="section-header">
          <h2 class="section-title">核心业务</h2>
          <p class="section-subtitle">我们的专业服务领域</p>
        </div>
        <div class="services-grid">
          <div class="service-card">
            <div class="service-icon">🎯</div>
            <h3>企业咨询</h3>
            <p>为企业提供数字化转型战略规划和咨询服务，帮助企业明确发展方向</p>
          </div>
          <div class="service-card">
            <div class="service-icon">💻</div>
            <h3>软件开发</h3>
            <p>定制化的软件开发和系统集成服务，满足企业独特的业务需求</p>
          </div>
          <div class="service-card">
            <div class="service-icon">☁️</div>
            <h3>云服务</h3>
            <p>提供云计算解决方案和云迁移服务，降低企业IT成本</p>
          </div>
          <div class="service-card">
            <div class="service-icon">🛡️</div>
            <h3>安全服务</h3>
            <p>全面的网络安全和数据保护解决方案，保障企业信息安全</p>
          </div>
          <div class="service-card">
            <div class="service-icon">📊</div>
            <h3>数据分析</h3>
            <p>大数据分析和商业智能服务，帮助企业做出数据驱动的决策</p>
          </div>
          <div class="service-card">
            <div class="service-icon">🎨</div>
            <h3>UI/UX设计</h3>
            <p>用户体验设计和界面设计，打造美观易用的数字产品</p>
          </div>
        </div>
      </div>
    </section>

    <section id="contact" class="contact-section">
      <div class="container">
        <div class="section-header">
          <h2 class="section-title">联系我们</h2>
          <p class="section-subtitle">期待与您的合作</p>
        </div>
        <div class="contact-content">
          <div class="contact-info">
            <div class="contact-item">
              <div class="contact-icon">📍</div>
              <div>
                <h4>地址</h4>
                <p>北京市海淀区中关村科技园</p>
              </div>
            </div>
            <div class="contact-item">
              <div class="contact-icon">📞</div>
              <div>
                <h4>电话</h4>
                <p>400-888-8888</p>
              </div>
            </div>
            <div class="contact-item">
              <div class="contact-icon">✉️</div>
              <div>
                <h4>邮箱</h4>
                <p>contact@brillianworld.com</p>
              </div>
            </div>
            <div class="contact-item">
              <div class="contact-icon">⏰</div>
              <div>
                <h4>工作时间</h4>
                <p>周一至周五 9:00 - 18:00</p>
              </div>
            </div>
          </div>
          <form class="contact-form" @submit.prevent="handleContactSubmit">
            <div class="form-group">
              <input type="text" v-model="contactForm.name" placeholder="您的姓名" required />
            </div>
            <div class="form-group">
              <input type="email" v-model="contactForm.email" placeholder="您的邮箱" required />
            </div>
            <div class="form-group">
              <input type="tel" v-model="contactForm.phone" placeholder="您的电话" />
            </div>
            <div class="form-group">
              <textarea v-model="contactForm.message" rows="5" placeholder="请输入您的留言" required></textarea>
            </div>
            <button type="submit" class="btn btn-primary btn-lg">发送留言</button>
          </form>
        </div>
      </div>
    </section>

    <footer class="footer">
      <div class="container">
        <div class="footer-content">
          <div class="footer-brand">
            <div class="logo">
              <img src="../assets/hero.png" alt="Brillian World" class="logo-img" />
              <span class="logo-text">Brillian World</span>
            </div>
            <p>连接智慧，共创未来。致力于为客户提供创新的数字化解决方案。</p>
          </div>
          <div class="footer-links">
            <h4>快速链接</h4>
            <ul>
              <li><router-link to="/">首页</router-link></li>
              <li><router-link to="/login">登录</router-link></li>
              <li><router-link to="/register">注册</router-link></li>
            </ul>
          </div>
          <div class="footer-links">
            <h4>服务支持</h4>
            <ul>
              <li><a href="#services">核心业务</a></li>
              <li><a href="#about">关于我们</a></li>
              <li><a href="#contact">联系我们</a></li>
            </ul>
          </div>
          <div class="footer-links">
            <h4>法律信息</h4>
            <ul>
              <li><a href="#">隐私政策</a></li>
              <li><a href="#">服务条款</a></li>
              <li><a href="#">Cookie政策</a></li>
            </ul>
          </div>
        </div>
        <div class="footer-bottom">
          <p>&copy; 2024 Brillian World. All rights reserved.</p>
        </div>
      </div>
    </footer>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import AppHeader from '../components/AppHeader.vue'

const contactForm = ref({
  name: '',
  email: '',
  phone: '',
  message: ''
})

const handleContactSubmit = () => {
  alert('感谢您的留言！我们会尽快与您联系。')
  contactForm.value = {
    name: '',
    email: '',
    phone: '',
    message: ''
  }
}
</script>

<style scoped>
.home-page {
  min-height: 100vh;
  background: #f8fafc;
}

.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 20px;
}

.hero-section {
  padding: 8rem 0 4rem;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  min-height: 90vh;
  display: flex;
  align-items: center;
}

.hero-content {
  max-width: 600px;
}

.hero-title {
  font-size: 3.5rem;
  font-weight: 800;
  margin-bottom: 1.5rem;
  line-height: 1.2;
}

.hero-description {
  font-size: 1.25rem;
  line-height: 1.8;
  margin-bottom: 2rem;
  opacity: 0.95;
}

.hero-actions {
  display: flex;
  gap: 1rem;
  flex-wrap: wrap;
}

.btn {
  padding: 0.625rem 1.25rem;
  border-radius: 8px;
  font-weight: 600;
  text-decoration: none;
  transition: all 0.3s;
  cursor: pointer;
  border: none;
  font-size: 0.875rem;
}

.btn-primary {
  background: #3b82f6;
  color: white;
}

.btn-primary:hover {
  background: #2563eb;
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(59, 130, 246, 0.4);
}

.btn-outline {
  background: transparent;
  color: white;
  border: 2px solid white;
}

.btn-outline:hover {
  background: white;
  color: #667eea;
}

.btn-lg {
  padding: 0.875rem 2rem;
  font-size: 1rem;
}

.hero-visual {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 1.5rem;
  margin-top: 3rem;
}

.hero-card {
  background: rgba(255, 255, 255, 0.15);
  backdrop-filter: blur(10px);
  padding: 2rem;
  border-radius: 12px;
  text-align: center;
  transition: transform 0.3s;
}

.hero-card:hover {
  transform: translateY(-5px);
}

.hero-card-icon {
  font-size: 3rem;
  margin-bottom: 1rem;
}

.hero-card h3 {
  font-size: 1.25rem;
  margin-bottom: 0.5rem;
}

.hero-card p {
  font-size: 0.875rem;
  opacity: 0.9;
}

@media (max-width: 992px) {
  .hero-section .container {
    flex-direction: column;
    text-align: center;
  }

  .hero-content {
    max-width: 100%;
  }

  .hero-actions {
    justify-content: center;
  }

  .hero-visual {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 576px) {
  .hero-title {
    font-size: 2.5rem;
  }

  .hero-visual {
    grid-template-columns: 1fr;
  }

  .hero-actions {
    flex-direction: column;
  }

  .hero-actions .btn {
    width: 100%;
  }
}

.section-header {
  text-align: center;
  margin-bottom: 3rem;
}

.section-title {
  font-size: 2.5rem;
  font-weight: 700;
  color: #1e293b;
  margin-bottom: 1rem;
}

.section-subtitle {
  font-size: 1.125rem;
  color: #64748b;
}

.about-section {
  padding: 5rem 0;
  background: white;
}

.about-content {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 4rem;
  align-items: center;
}

.about-text p {
  color: #64748b;
  line-height: 1.8;
  margin-bottom: 1.5rem;
}

.about-stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 2rem;
  margin-top: 2rem;
  padding-top: 2rem;
  border-top: 1px solid #e2e8f0;
}

.stat-number {
  font-size: 2.5rem;
  font-weight: 700;
  color: #3b82f6;
  margin-bottom: 0.5rem;
}

.stat-label {
  color: #64748b;
  font-size: 0.875rem;
}

.about-image img {
  width: 100%;
  border-radius: 12px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.1);
}

@media (max-width: 992px) {
  .about-content {
    grid-template-columns: 1fr;
    gap: 2rem;
  }

  .about-image {
    order: -1;
  }
}

@media (max-width: 576px) {
  .about-stats {
    grid-template-columns: 1fr;
    text-align: center;
  }
}

.services-section {
  padding: 5rem 0;
  background: #f8fafc;
}

.services-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 2rem;
}

.service-card {
  background: white;
  padding: 2rem;
  border-radius: 12px;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.05);
  transition: all 0.3s;
}

.service-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.1);
}

.service-icon {
  font-size: 3rem;
  margin-bottom: 1rem;
}

.service-card h3 {
  font-size: 1.5rem;
  font-weight: 600;
  color: #1e293b;
  margin-bottom: 1rem;
}

.service-card p {
  color: #64748b;
  line-height: 1.6;
}

@media (max-width: 992px) {
  .services-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 576px) {
  .services-grid {
    grid-template-columns: 1fr;
  }
}

.contact-section {
  padding: 5rem 0;
  background: white;
}

.contact-content {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 4rem;
}

.contact-info {
  display: flex;
  flex-direction: column;
  gap: 2rem;
}

.contact-item {
  display: flex;
  gap: 1rem;
}

.contact-icon {
  font-size: 2rem;
  flex-shrink: 0;
}

.contact-item h4 {
  color: #1e293b;
  font-weight: 600;
  margin-bottom: 0.5rem;
}

.contact-item p {
  color: #64748b;
}

.contact-form {
  background: #f8fafc;
  padding: 2rem;
  border-radius: 12px;
}

.form-group {
  margin-bottom: 1.5rem;
}

.form-group input,
.form-group textarea {
  width: 100%;
  padding: 0.875rem;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  font-size: 1rem;
  transition: border-color 0.3s;
  box-sizing: border-box;
  font-family: inherit;
}

.form-group input:focus,
.form-group textarea:focus {
  outline: none;
  border-color: #3b82f6;
}

.form-group textarea {
  resize: vertical;
}

@media (max-width: 992px) {
  .contact-content {
    grid-template-columns: 1fr;
    gap: 2rem;
  }
}

.footer {
  background: #1e293b;
  color: white;
  padding: 3rem 0 1.5rem;
}

.footer-content {
  display: grid;
  grid-template-columns: 2fr 1fr 1fr 1fr;
  gap: 3rem;
  margin-bottom: 2rem;
}

.footer-brand .logo {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 1rem;
}

.footer-brand .logo-img {
  width: 40px;
  height: 40px;
}

.footer-brand .logo-text {
  font-size: 1.5rem;
  font-weight: 700;
}

.footer-brand p {
  color: #94a3b8;
  line-height: 1.6;
}

.footer-links h4 {
  margin-bottom: 1rem;
  font-weight: 600;
}

.footer-links ul {
  list-style: none;
  padding: 0;
}

.footer-links li {
  margin-bottom: 0.75rem;
}

.footer-links a {
  color: #94a3b8;
  text-decoration: none;
  transition: color 0.3s;
}

.footer-links a:hover {
  color: white;
}

.footer-bottom {
  border-top: 1px solid #334155;
  padding-top: 1.5rem;
  text-align: center;
  color: #94a3b8;
}

@media (max-width: 992px) {
  .footer-content {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 576px) {
  .footer-content {
    grid-template-columns: 1fr;
    text-align: center;
  }

  .footer-brand .logo {
    justify-content: center;
  }
}
</style>
