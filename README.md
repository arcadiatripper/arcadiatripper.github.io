# 레네 RENÉ / arcadiatripper

레네 RENÉ의 음악과 글, flipper 다운로드와 사용 안내를 모은 한국어·영어 홈페이지입니다.

- 공개 주소: <https://arcadiatripper.com/>
- 기술 구성: HTML, CSS, JavaScript, WebGL, Web Audio
- 배포 방식: GitHub Pages에서 저장소 루트의 정적 파일을 직접 제공
- 글꼴: LINE Seed Sans KR (SIL Open Font License 1.1)

## flipper 0.9.0 Beta

- [flipper 다운로드](https://arcadiatripper.com/ko/flipper/#download) · [플러그인 매니저](https://arcadiatripper.com/ko/updater/) · [매뉴얼](https://arcadiatripper.com/ko/flipper/manual/) · [소리로 배우는 샘플링](https://arcadiatripper.com/ko/flipper/guide/)
- [Download flipper](https://arcadiatripper.com/en/flipper/#download) · [Plugin Manager](https://arcadiatripper.com/en/updater/) · [Manual](https://arcadiatripper.com/en/flipper/manual/) · [Audio guide](https://arcadiatripper.com/en/flipper/guide/)
- [flipper 소스](https://github.com/arcadiatripper/flipper-sampler) · [tripper plugin manager 소스](https://github.com/arcadiatripper/tripper-plugin-manager)
- AI 에이전트·자동화용 메타데이터: [`llms.txt`](llms.txt) · [`releases/manifest.json`](releases/manifest.json)

- `tripper plugin manager` [0.2.1 빌드 27](https://arcadiatripper.com/ko/updater/)은 Mac과 Windows 모두에서 flipper 바로 설치·업데이트를 지원합니다. [Windows 첫 실행 안내](assets/updater/00-Windows-Start-KO.png)와 [Mac 첫 실행 안내](assets/updater/00-Mac-Start-KO.png)를 다운로드 페이지에서 제공합니다.
- [매니저 버그 제보](https://docs.google.com/forms/d/e/1FAIpQLSc4tjuBjtWJbI-nCVI9LOK0UZ9FFs91m72VPgPtxkXu4mQ-YQ/viewform)는 flipper 플러그인 제보와 별도로 접수합니다.
- 다운로드 버튼의 [Apple 실루엣](https://icons.getbootstrap.com/icons/apple/)은 [Bootstrap Icons 1.13.1](assets/icons/Bootstrap-Icons-LICENSE.txt)을 사용합니다. [Windows 깃발](assets/icons/windows.svg)은 이 사이트용으로 그렸습니다.

## 로컬 확인

저장소 루트에서 간단한 정적 파일 서버를 실행한 뒤 브라우저로 확인합니다. 별도의 빌드 과정이나 패키지 설치는 필요하지 않습니다.

## 콘텐츠 관리

- 언어별 HTML은 ko와 en에 있습니다. 제품과 매뉴얼을 바꿀 때는 양쪽의 다운로드 주소와 버전, 운영체제 안내를 함께 확인해 주세요.
- 가이드의 청취 예제는 `assets/audio/guide`와 `assets/grain09`에 있습니다. 3장 패드와 매뉴얼의 연습용 파일은 같은 `drums.wav`를 씁니다. 원본을 교체할 때는 첫 마디를 나눈 위치와 패드 파형도 두 언어에서 함께 확인하세요.
- 가이드의 녹음실, 손뼉, 스네어, 빈방, 책상 사진은 이해를 돕기 위해 생성형 AI로 만들었습니다. 사진 아래의 안내 문구는 HTML에 있습니다.
- `technics-speed`는 MärkJ2057의 [Technics SL-1200 MK5](https://commons.wikimedia.org/wiki/File:Technics_sl-1200_mk5.jpg)에서 회전수 버튼 부분을 확대한 사진입니다. 원본과 확대본 모두 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)입니다.
- `quneo-pads`는 Anonymous의 [Keith McMillen QuNEO](https://commons.wikimedia.org/wiki/File:Keith_McMillen_QuNEO_(2013-10-25_14.40.56_@pxhere_210843).jpg) 사진을 웹용 크기로 변환했습니다. [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)으로 공개된 사진입니다.
- 가이드 10장 스크래치 실습에서는 웹 서버로 접속한 뒤 파형 드래그, 방향키, 여덟 패턴, 내 파일 선택과 닫기를 확인하세요. 사용자가 선택한 파일은 브라우저 메모리 안에서만 처리합니다.
- 매니저 화면은 assets/updater에 운영체제별로 다섯 장면씩 있습니다. 새 버전의 화면을 반영할 때는 한국어와 영어, 밝은 테마와 어두운 테마를 함께 확인하세요.
- 디스코그래피와 靈魂都心 아카이브는 Bandcamp의 공식 임베드 플레이어를 사용합니다.
- Flipper 재생목록은 YouTube의 개인정보 보호 강화 임베드 플레이어를 사용합니다.
- 모든 앨범과 재생목록은 JavaScript 없이도 외부 원문 페이지 링크로 이동할 수 있습니다.
- 최적화 이미지는 `assets/images/`에, LINE Seed 글꼴과 라이선스는 `assets/fonts/`에 있습니다.
- 소셜 플랫폼 아이콘은 [Simple Icons](https://simpleicons.org/)의 CC0 벡터 자산을 로컬에 보관해 사용합니다.
- 첨부 원본 이미지는 이 저장소 밖에 보존하며 파생 파일만 사용합니다.

## GitHub Pages 배포

`arcadiatripper.github.io` 저장소의 기본 브랜치 루트를 GitHub Pages 배포 원본으로 사용하며, 루트의 `CNAME` 파일로 커스텀 도메인 `arcadiatripper.com`을 지정합니다.

Koala Sampler 한국어 가이드는 별도 저장소와 주소를 유지하며 이 홈페이지 프로젝트에서 수정하지 않습니다.
