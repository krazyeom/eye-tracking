# 👁️ Eye Tracking Particles

시선을 따라 움직이는 인터랙티브 파티클 시스템

![Demo](https://img.shields.io/badge/Demo-Live-brightgreen)
![License](https://img.shields.io/badge/License-MIT-blue)

## ✨ 특징

- **아이트래킹**: WebGazer.js를 사용한 웹캠 기반 시선 추적
- **파티클 시스템**: 시선/마우스를 따라 반응하는 컬러풀한 파티클
- **9포인트 캘리브레이션**: 정확한 시선 추적을 위한 캘리브레이션 시스템
- **프리미엄 UI**: 글래스모피즘 디자인과 부드러운 애니메이션
- **마우스 폴백**: 아이트래킹 비활성시 마우스로 제어 가능

## 🚀 시작하기

### 로컬에서 실행

```bash
# 프로젝트 클론
git clone https://github.com/krazyeom/particle.git
cd particle

# 로컬 서버 실행
python3 -m http.server 8080

# 브라우저에서 열기
# http://localhost:8080
```

### 사용 방법

1. **카메라 시작** 버튼을 클릭하여 웹캠을 활성화합니다
2. **캘리브레이션** 버튼을 클릭하고, 9개의 점을 바라보면서 클릭합니다
3. **트래킹 시작** 버튼을 클릭하면 시선으로 파티클을 제어할 수 있습니다

## 🛠️ 기술 스택

- **HTML5 Canvas**: 파티클 렌더링
- **WebGazer.js**: 웹캠 기반 아이트래킹
- **Vanilla CSS**: 글래스모피즘 UI 디자인
- **JavaScript (ES6+)**: 애플리케이션 로직

## 📁 프로젝트 구조

```
particle/
├── index.html      # 메인 HTML
├── styles.css      # 스타일시트
├── particles.js    # 파티클 시스템
├── app.js          # 앱 메인 로직
└── README.md       # 프로젝트 설명
```

## 📝 라이선스

MIT License © 2026 krazyeom

---

Made with ♥ by **krazyeom**
