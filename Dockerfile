# 1. 빌드 스테이지: 의존성 설치 및 최적화
FROM node:18-alpine AS build

# 작업 디렉토리 설정
WORKDIR /app

# 캐시 효율을 위해 패키지 파일만 먼저 복사
COPY package*.json ./

# 프로덕션 의존성만 설치 (package-lock.json 기준)
RUN npm ci --only=production

# 2. 실행 스테이지: 실제 서비스용 이미지
FROM node:18-alpine

# 보안을 위해 시스템 시간대 설정 (필요시)
RUN apk add --no-cache tzdata && \
    cp /usr/share/zoneinfo/Asia/Seoul /etc/localtime && \
    echo "Asia/Seoul" > /etc/timezone

# 작업 디렉토리 설정
WORKDIR /app

# 환경 변수 기본값 설정
ENV NODE_ENV=production
ENV PORT=3000

# 보안을 위해 root가 아닌 node 사용자 사용
USER node

# 빌드 스테이지에서 생성된 node_modules와 소스 코드 복사
# --chown 옵션으로 소유권 변경을 한 번에 처리
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --chown=node:node . .

# 서비스 포트 노출
EXPOSE 3000

# 애플리케이션 실행
CMD ["node", "index.js"]
