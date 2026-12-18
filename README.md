# 레네 RENÉ / arcadiatripper

레네 RENÉ의 음악과 글, flipper 다운로드와 사용 안내를 모은 한국어·영어 홈페이지입니다.

- 공개 주소: <https://arcadiatripper.com/>
- 기술 구성: HTML, CSS, JavaScript, WebGL, Web Audio
- 배포 방식: GitHub Pages에서 저장소 루트의 정적 파일을 직접 제공
- 글꼴: LINE Seed Sans KR (SIL Open Font License 1.1)

## flipper 0.9.0 Beta

- [flipper 다운로드](https://arcadiatripper.com/ko/flipper/#download) · [업데이터](https://arcadiatripper.com/ko/updater/) · [매뉴얼](https://arcadiatripper.com/ko/flipper/manual/) · [소리로 배우는 샘플링](https://arcadiatripper.com/ko/flipper/guide/)
- [Download flipper](https://arcadiatripper.com/en/flipper/#download) · [Updater](https://arcadiatripper.com/en/updater/) · [Manual](https://arcadiatripper.com/en/flipper/manual/) · [Audio guide](https://arcadiatripper.com/en/flipper/guide/)
- [flipper 소스](https://github.com/arcadiatripper/flipper-sampler) · [tripper plugin manager 소스](https://github.com/arcadiatripper/tripper-plugin-manager)

- Windows용 매니저는 ZIP 전체를 풀고 `tripper plugin manager.exe`를 실행합니다.
- 다운로드 버튼의 [Apple](https://icons.getbootstrap.com/icons/apple/) 및 [Windows](https://icons.getbootstrap.com/icons/windows/) 표시는 Bootstrap Icons 1.13.1을 사용합니다. [라이선스](assets/icons/Bootstrap-Icons-LICENSE.txt)

## 로컬 확인

저장소 루트에서 간단한 정적 파일 서버를 실행한 뒤 브라우저로 확인합니다. 별도의 빌드 과정이나 패키지 설치는 필요하지 않습니다.

## 콘텐츠 관리

- 언어별 HTML은 ko와 en에 있습니다. 제품과 매뉴얼을 바꿀 때는 양쪽의 다운로드 주소와 버전, 운영체제 안내를 함께 확인해 주세요.
- 가이드의 청취 예제는 assets/audio/guide와 assets/grain09에 있습니다. 웹 서버에서 재생을 확인해 주세요.

- 디스코그래피와 靈魂都心 아카이브는 Bandcamp의 공식 임베드 플레이어를 사용합니다.
- Flipper 재생목록은 YouTube의 개인정보 보호 강화 임베드 플레이어를 사용합니다.
- 모든 앨범과 재생목록은 JavaScript 없이도 외부 원문 페이지 링크로 이동할 수 있습니다.
- 최적화 이미지는 `assets/images/`에, LINE Seed 글꼴과 라이선스는 `assets/fonts/`에 있습니다.
- 소셜 플랫폼 아이콘은 [Simple Icons](https://simpleicons.org/)의 CC0 벡터 자산을 로컬에 보관해 사용합니다.
- 첨부 원본 이미지는 이 저장소 밖에 보존하며 파생 파일만 사용합니다.

## GitHub Pages 배포

`arcadiatripper.github.io` 저장소의 기본 브랜치 루트를 GitHub Pages 배포 원본으로 사용하며, 루트의 `CNAME` 파일로 커스텀 도메인 `arcadiatripper.com`을 지정합니다.

Koala Sampler 한국어 가이드는 별도 저장소와 주소를 유지하며 이 홈페이지 프로젝트에서 수정하지 않습니다.
