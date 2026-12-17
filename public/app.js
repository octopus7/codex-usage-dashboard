import {
  RESET_FORECAST_DEFAULT_DAYS,
  RESET_FORECAST_MAX_DAYS,
  RESET_FORECAST_MIN_DAYS,
  buildResetForecasts,
  isResetNote,
  isTiboResetNote
} from "./chart-projection.js";
import { dateChangeGuideTimestamps } from "./chart-grid.js";
import { CREDIT_END, creditSegments } from "./credit.js";
import { resolveResetForecastDays } from "./reset-forecast-state.js";
import {
  availableUsageTypes,
  hasUsageDataInRange
} from "./dashboard-state.js";

const LANGUAGE_STORAGE_KEY = "codex-dashboard-language";
const THEME_STORAGE_KEY = "codex-dashboard-theme";
const SMOOTH_CHART_COOKIE = "codex-dashboard-smooth-chart";
const RESET_FORECAST_COOKIE = "codex-dashboard-reset-forecast";
const RESET_FORECAST_DAYS_STORAGE_KEY = "codex-dashboard-reset-forecast-days";
const SUPPORTED_LANGUAGES = ["en", "ko", "ja"];
const SUPPORTED_THEMES = ["midnight", "ocean", "forest", "pink-beige", "amber"];
const LANGUAGE_LOCALES = { en: "en-US", ko: "ko-KR", ja: "ja-JP" };
const TRANSLATIONS = {
  en: {
    pageTitle: "Codex Usage Dashboard", appTitle: "Codex Usage", refresh: "Refresh",
    description: "Collect 5-hour and weekly usage independently and compare them on one timeline.",
    language: "Language", checking: "Checking connection", connected: "D1 connected", connectionError: "Connection error", setupNeeded: "Setup required",
    adminLogin: "Admin login", adminLogout: "Log out", addUsage: "Add usage", range: "Range", hour: "hour", hours: "hours", day: "day", days: "days", week: "week", weeks: "weeks",
    previous: "Previous period", next: "Next period", swipePrevious: "Swipe left for previous period", summary: "Usage summary", current: "current", change: "change", noData: "No data", refreshes: "refreshes", carried: "previous value carried", baseline: "includes baseline before range",
    chartTitle: "5-hour · Weekly usage trend", chartDescription: "Values stay flat until the next measurement; decreases are treated as resets and split the line.", series: "Displayed series", fiveHour: "5-hour", weekly: "Weekly", chartAria: "Codex 5-hour and weekly usage step chart", chartEmpty: "No data to display for this range.", chooseSeries: "Select a series from the legend.", selectedDataEmpty: "No usage data for the selected range.",
    tableTitle: "Independent measurements", tableDescription: "5-hour and weekly data are stored as separate records.", type: "Type", measuredAt: "Measured at", utilization: "Utilization", source: "Source", note: "Note", admin: "Admin", expand: "Expand records", collapse: "Collapse records", page: "Page", of: "of",
    setupEyebrow: "One-time setup", setupTitle: "Create admin password", setupHelp: "No admin password exists yet. The password will be used for manual additions and deletions. Plaintext is not stored; only a salted hash is kept in D1.", security: "Set the password immediately after deployment.", newPassword: "New password", confirmPassword: "Confirm new password", later: "Later", savePassword: "Save password",
    adminFeatures: "Admin features", loginTitle: "Admin login", loginHelp: "Only this browser receives an HttpOnly session cookie. After login, usage add and delete controls become available.", password: "Password", cancel: "Cancel", login: "Log in",
    manualEntry: "Manual time-series entry", addTitle: "Add usage", usageType: "Usage type", measuredTime: "Measured at", usagePercent: "Utilization (%)", placeholderPercent: "e.g. 42.5", optional: "Optional", save: "Save", close: "Close", delete: "Delete", deploymentUnavailable: "Deployment information unavailable", deployed: "Deployed", commit: "Commit", run: "Run", unableLoadTable: "Unable to load table records.",
    cannotLoad: "Unable to load usage data.", adminStatusFailed: "Unable to check admin status.", passwordMismatch: "Passwords do not match.", passwordMin: "Password must be at least 10 characters.", passwordSetupFailed: "Unable to set the admin password.", passwordSetupSuccess: "Admin password set and logged in.", loginFailed: "Login failed.", loginSuccess: "Logged in as admin.", logoutFailed: "Logout failed.", logoutSuccess: "Logged out.", sessionExpired: "Your admin session expired. Please log in again.", loginRequired: "Admin login is required for add and delete operations.", passwordRequired: "Set an admin password first.", saveFailed: "Unable to save.", deleteFailed: "Unable to delete.", confirmDelete: "Delete {label} data (ID {id}, {time})?", deleted: "{label} data deleted.", added: "{label} usage added."
  },
  ko: {
    pageTitle: "Codex 사용량 대시보드", appTitle: "Codex 사용량", description: "5시간 및 주간 사용량을 독립적으로 수집하고 하나의 시간축에서 비교합니다.", language: "언어", checking: "연결 확인 중", connected: "D1 연결됨", connectionError: "연결 오류", setupNeeded: "설정 확인 필요", adminLogin: "관리자 로그인", adminLogout: "로그아웃", addUsage: "사용량 추가", range: "조회 범위", hour: "시간", hours: "시간", day: "일", days: "일", week: "주", weeks: "주", previous: "이전 기간", next: "다음 기간", swipePrevious: "왼쪽으로 스와이프하면 이전 기간", summary: "사용량 요약", current: "현재", change: "변화", noData: "데이터 없음", refreshes: "회 갱신", carried: "이전 값 유지", baseline: "범위 시작 전 기준점 포함", chartTitle: "5시간 · 주간 사용량 추이", chartDescription: "다음 측정값이 올 때까지 값을 평탄하게 유지하며, 값이 감소하면 리셋으로 판단해 선을 끊습니다.", series: "표시 시리즈", fiveHour: "5시간", weekly: "주간", chartAria: "5시간 및 주간 Codex 사용량 계단형 시계열 차트", chartEmpty: "이 기간에는 표시할 데이터가 없습니다.", chooseSeries: "범례에서 표시할 시계열을 선택하세요.", selectedDataEmpty: "선택한 기간에 사용량 데이터가 없습니다.", tableTitle: "독립 측정 기록", tableDescription: "5시간과 주간 데이터는 서로 다른 행으로 저장됩니다.", type: "종류", measuredAt: "측정 시각", utilization: "사용률", source: "출처", note: "메모", admin: "관리", expand: "기록 펼치기", collapse: "기록 접기", page: "페이지", of: "/", setupEyebrow: "최초 1회 설정", setupTitle: "관리자 비밀번호 만들기", setupHelp: "아직 관리자 비밀번호가 없습니다. 비밀번호는 수동 추가와 삭제에 사용됩니다. 원문은 저장되지 않고 D1에는 salt가 적용된 해시만 보관됩니다.", security: "배포 직후 관리자 비밀번호를 설정하세요.", newPassword: "새 비밀번호", confirmPassword: "새 비밀번호 확인", later: "나중에", savePassword: "비밀번호 저장", adminFeatures: "관리 기능", loginTitle: "관리자 로그인", loginHelp: "로그인한 브라우저에만 HttpOnly 세션 쿠키가 발급됩니다. 로그인 후 사용량 추가와 삭제 버튼이 표시됩니다.", password: "비밀번호", cancel: "취소", login: "로그인", manualEntry: "독립 시계열 수동 입력", addTitle: "사용량 추가", usageType: "사용량 종류", measuredTime: "측정 시각", usagePercent: "사용률(%)", placeholderPercent: "예: 42.5", optional: "선택", save: "저장", close: "닫기", delete: "삭제", deploymentUnavailable: "배포 정보 없음", deployed: "배포", commit: "커밋", run: "실행", unableLoadTable: "테이블 기록을 불러올 수 없습니다.", cannotLoad: "사용량을 조회하지 못했습니다.", adminStatusFailed: "관리자 상태를 확인하지 못했습니다.", passwordMismatch: "비밀번호 확인 값이 일치하지 않습니다.", passwordMin: "비밀번호는 10자 이상이어야 합니다.", passwordSetupFailed: "관리자 비밀번호 설정에 실패했습니다.", passwordSetupSuccess: "관리자 비밀번호를 설정하고 로그인했습니다.", loginFailed: "로그인에 실패했습니다.", loginSuccess: "관리자로 로그인했습니다.", logoutFailed: "로그아웃에 실패했습니다.", logoutSuccess: "로그아웃했습니다.", sessionExpired: "관리자 세션이 만료되었습니다. 다시 로그인하세요.", loginRequired: "추가·삭제를 위해 관리자 로그인이 필요합니다.", passwordRequired: "먼저 관리자 비밀번호를 설정하세요.", saveFailed: "저장에 실패했습니다.", deleteFailed: "삭제에 실패했습니다.", confirmDelete: "{label} 데이터(ID {id}, {time})를 삭제하시겠습니까?", deleted: "{label} 데이터를 삭제했습니다.", added: "{label} 사용량을 추가했습니다."
  },
  ja: {
    pageTitle: "Codex 使用量ダッシュボード", appTitle: "Codex 使用量", description: "5時間と週間の使用量を個別に収集し、1つの時間軸で比較します。", language: "言語", checking: "接続を確認中", connected: "D1 接続済み", connectionError: "接続エラー", setupNeeded: "設定の確認が必要", adminLogin: "管理者ログイン", adminLogout: "ログアウト", addUsage: "使用量を追加", range: "範囲", hour: "時間", hours: "時間", day: "日", days: "日", week: "週", weeks: "週", previous: "前の期間", next: "次の期間", swipePrevious: "左にスワイプすると前の期間", summary: "使用量の概要", current: "現在", change: "変化", noData: "データなし", refreshes: "回更新", carried: "前の値を維持", baseline: "範囲開始前の基準値を含む", chartTitle: "5時間 · 週間使用量の推移", chartDescription: "次の測定値が来るまで値を水平に保ち、値が減少した場合はリセットとして線を分割します。", series: "表示する系列", fiveHour: "5時間", weekly: "週間", chartAria: "Codex 5時間および週間使用量の階段時系列グラフ", chartEmpty: "この期間に表示できるデータはありません。", chooseSeries: "凡例から表示する系列を選択してください。", selectedDataEmpty: "選択した期間に使用量データがありません。", tableTitle: "個別測定記録", tableDescription: "5時間と週間のデータは別々の行に保存されます。", type: "種類", measuredAt: "測定時刻", utilization: "使用率", source: "ソース", note: "メモ", admin: "管理", expand: "記録を展開", collapse: "記録を折りたたむ", page: "ページ", of: "/", setupEyebrow: "初回のみ設定", setupTitle: "管理者パスワードを作成", setupHelp: "管理者パスワードがまだありません。手動追加と削除に使用します。平文は保存せず、D1にはsalt付きハッシュのみ保存します。", security: "デプロイ後すぐに管理者パスワードを設定してください。", newPassword: "新しいパスワード", confirmPassword: "新しいパスワードの確認", later: "後で", savePassword: "パスワードを保存", adminFeatures: "管理機能", loginTitle: "管理者ログイン", loginHelp: "ログインしたブラウザだけにHttpOnlyセッションCookieを発行します。ログイン後に追加と削除ボタンが表示されます。", password: "パスワード", cancel: "キャンセル", login: "ログイン", manualEntry: "時系列データを手動入力", addTitle: "使用量を追加", usageType: "使用量の種類", measuredTime: "測定時刻", usagePercent: "使用率(%)", placeholderPercent: "例: 42.5", optional: "任意", save: "保存", close: "閉じる", delete: "削除", deploymentUnavailable: "デプロイ情報なし", deployed: "デプロイ", commit: "コミット", run: "実行", unableLoadTable: "テーブル記録を読み込めません。", cannotLoad: "使用量を読み込めません。", adminStatusFailed: "管理者状態を確認できません。", passwordMismatch: "パスワードが一致しません。", passwordMin: "パスワードは10文字以上必要です。", passwordSetupFailed: "管理者パスワードを設定できません。", passwordSetupSuccess: "管理者パスワードを設定してログインしました。", loginFailed: "ログインに失敗しました。", loginSuccess: "管理者としてログインしました。", logoutFailed: "ログアウトに失敗しました。", logoutSuccess: "ログアウトしました。", sessionExpired: "管理者セッションの有効期限が切れました。再度ログインしてください。", loginRequired: "追加と削除には管理者ログインが必要です。", passwordRequired: "先に管理者パスワードを設定してください。", saveFailed: "保存に失敗しました。", deleteFailed: "削除に失敗しました。", confirmDelete: "{label}データ(ID {id}, {time})を削除しますか？", deleted: "{label}データを削除しました。", added: "{label}の使用量を追加しました。"
  }
};

TRANSLATIONS.ko.refresh = "새로고침";
TRANSLATIONS.ja.refresh = "更新";

TRANSLATIONS.en.useSmoothChart = "Switch to smooth graph";
TRANSLATIONS.en.useStepChart = "Switch to step graph";
TRANSLATIONS.en.chartAriaSmooth = "Codex 5-hour and weekly usage smooth time-series chart";
TRANSLATIONS.en.chartDescriptionSmooth = "Measurements are connected with a smooth curve; decreases are treated as resets and split the line.";
TRANSLATIONS.ko.useSmoothChart = "곡선형 그래프로 전환";
TRANSLATIONS.ko.useStepChart = "계단형 그래프로 전환";
TRANSLATIONS.ko.chartAriaSmooth = "5시간 및 주간 Codex 사용량 곡선형 시계열 차트";
TRANSLATIONS.ko.chartDescriptionSmooth = "측정값을 부드러운 곡선으로 연결하며, 값이 감소하면 리셋으로 판단해 선을 끊습니다.";
TRANSLATIONS.ja.useSmoothChart = "滑らかなグラフに切り替え";
TRANSLATIONS.ja.useStepChart = "階段グラフに切り替え";
TRANSLATIONS.ja.chartAriaSmooth = "Codex 5時間および週間使用量の滑らかな時系列グラフ";
TRANSLATIONS.ja.chartDescriptionSmooth = "測定値を滑らかな曲線で結び、値が減少した場合はリセットとして線を分割します。";

TRANSLATIONS.en.resetForecast = "Show reset forecast";
TRANSLATIONS.en.resetForecastOn = "Hide reset forecast";
TRANSLATIONS.en.resetForecastDays = "Days to reach 100%";
TRANSLATIONS.en.decreaseForecastDays = "Decrease days to reach 100%";
TRANSLATIONS.en.increaseForecastDays = "Increase days to reach 100%";
TRANSLATIONS.ko.resetForecast = "리셋 예상 그래프 표시";
TRANSLATIONS.ko.resetForecastOn = "리셋 예상 그래프 숨기기";
TRANSLATIONS.ko.resetForecastDays = "100% 도달 일수";
TRANSLATIONS.ko.decreaseForecastDays = "100% 도달 일수 줄이기";
TRANSLATIONS.ko.increaseForecastDays = "100% 도달 일수 늘리기";
TRANSLATIONS.ja.resetForecast = "リセット予測を表示";
TRANSLATIONS.ja.resetForecastOn = "リセット予測を非表示";
TRANSLATIONS.ja.resetForecastDays = "100%到達日数";
TRANSLATIONS.ja.decreaseForecastDays = "100%到達日数を減らす";
TRANSLATIONS.ja.increaseForecastDays = "100%到達日数を増やす";

TRANSLATIONS.en.notePlaceholder = "Enter a note";
TRANSLATIONS.en.noteSaved = "Note saved.";
TRANSLATIONS.en.noteSaveFailed = "Unable to save the note.";
TRANSLATIONS.ko.notePlaceholder = "메모 입력";
TRANSLATIONS.ko.noteSaved = "메모를 저장했습니다.";
TRANSLATIONS.ko.noteSaveFailed = "메모를 저장하지 못했습니다.";
TRANSLATIONS.ja.notePlaceholder = "メモを入力";
TRANSLATIONS.ja.noteSaved = "メモを保存しました。";
TRANSLATIONS.ja.noteSaveFailed = "メモを保存できませんでした。";

TRANSLATIONS.en.swipePrevious = "Use the left arrow to view the previous period";
TRANSLATIONS.ko.swipePrevious = "왼쪽 이전 버튼으로 이전 기간을 확인할 수 있습니다";
TRANSLATIONS.ja.swipePrevious = "左矢印ボタンで前の期間を表示できます";

function detectLanguage() {
  const saved = localStorage.getItem(LANGUAGE_STORAGE_KEY);
  if (SUPPORTED_LANGUAGES.includes(saved)) return saved;
  const browserLanguages = navigator.languages?.length ? navigator.languages : [navigator.language];
  return browserLanguages.map((value) => value.slice(0, 2)).find((value) => SUPPORTED_LANGUAGES.includes(value)) || "en";
}

let currentLanguage = detectLanguage();
let currentTheme = detectTheme();

function detectTheme() {
  const saved = localStorage.getItem(THEME_STORAGE_KEY);
  if (saved === "rose") return "pink-beige";
  return SUPPORTED_THEMES.includes(saved) ? saved : "midnight";
}

function t(key, replacements = {}) {
  let value = TRANSLATIONS[currentLanguage]?.[key] || TRANSLATIONS.en[key] || key;
  return value.replace(/\{(\w+)\}/g, (_, name) => replacements[name] ?? `{${name}}`);
}

const USAGE_TYPES = ["5h", "week"];

const SERIES_META = {
  "5h": { label: "5시간", cssSuffix: "5h" },
  week: { label: "주간", cssSuffix: "week" },
  credit: { label: "크레딧", cssSuffix: "credit" }
};

const SCALES = {
  "1h": { label: "1시간", seconds: 60 * 60, bucket: 60 },
  "6h": { label: "6시간", seconds: 6 * 60 * 60, bucket: 5 * 60 },
  "12h": { label: "12시간", seconds: 12 * 60 * 60, bucket: 10 * 60 },
  "1d": { label: "1일", seconds: 24 * 60 * 60, bucket: 20 * 60 },
  "2d": { label: "2일", seconds: 2 * 24 * 60 * 60, bucket: 30 * 60 },
  "4d": { label: "4일", seconds: 4 * 24 * 60 * 60, bucket: 60 * 60 },
  "1w": { label: "1주", seconds: 7 * 24 * 60 * 60, bucket: 2 * 60 * 60 },
  "2w": { label: "2주", seconds: 14 * 24 * 60 * 60, bucket: 4 * 60 * 60 },
  "4w": { label: "4주", seconds: 28 * 24 * 60 * 60, bucket: 8 * 60 * 60 }
};

const METRICS = {
  percent: {
    label: "사용률",
    value: (row) => row?.usedPercent ?? null,
    format: (value) => `${formatNumber(value, 1)}%`,
    axisFloor: 0,
    axisPreferredMax: 100
  }
};

const params = new URLSearchParams(location.search);
const initialScale = SCALES[params.get("scale")] ? params.get("scale") : "1d";
const initialPage = Math.max(0, Number.parseInt(params.get("page") || "0", 10) || 0);
const initialMetric = METRICS[params.get("metric")] ? params.get("metric") : "percent";
const initialResetForecast = readCookie(RESET_FORECAST_COOKIE) === "1";
const initialVisibleTypes = new Set(
  (params.get("series") || "5h,week")
    .split(",")
    .filter((usageType) => USAGE_TYPES.includes(usageType))
);

if (initialVisibleTypes.size === 0) {
  initialVisibleTypes.add("5h");
  initialVisibleTypes.add("week");
}

const state = {
  scale: initialScale,
  page: initialPage,
  metric: initialMetric,
  visibleTypes: initialVisibleTypes,
  smoothChart: readCookie(SMOOTH_CHART_COOKIE) === "1",
  resetForecast: initialResetForecast,
  resetForecastDays: readResetForecastDays(initialResetForecast),
  loading: false,
  tableExpanded: false,
  tablePage: 0,
  tableLoading: false,
  tableEntries: [],
  tableTotalCount: 0,
  deployInfo: null,
  data: null,
  chartGeometry: null,
  adminConfigured: false,
  adminAuthenticated: false,
  authLoading: false
};

const elements = {
  languageSelect: document.querySelector("#language-select"),
  themeSelect: document.querySelector("#theme-select"),
  connectionStatus: document.querySelector("#connection-status"),
  scaleSelector: document.querySelector("#scale-selector"),
  previousButton: document.querySelector("#previous-button"),
  nextButton: document.querySelector("#next-button"),
  rangeTitle: document.querySelector("#range-title"),
  rangeSubtitle: document.querySelector("#range-subtitle"),
  fiveHourLatest: document.querySelector("#filter-current-5h"),
  fiveHourMeta: document.querySelector("#summary-5h-detail"),
  fiveHourChange: document.querySelector("#change-5h-value"),
  fiveHourCount: document.querySelector("#change-5h-detail"),
  weekLatest: document.querySelector("#filter-current-week"),
  weekMeta: document.querySelector("#summary-week-detail"),
  weekChange: document.querySelector("#change-week-value"),
  weekCount: document.querySelector("#change-week-detail"),
  chartCard: document.querySelector("#chart-card"),
  chartWrap: document.querySelector("#chart-wrap"),
  chart: document.querySelector("#usage-chart"),
  chartTooltip: document.querySelector("#chart-tooltip"),
  chartEmpty: document.querySelector("#chart-empty"),
  chartAppliedRange: document.querySelector("#chart-applied-range"),
  chartModeToggle: document.querySelector("#chart-mode-toggle"),
  resetForecastToggle: document.querySelector("#reset-forecast-toggle"),
  resetForecastStepper: document.querySelector("#reset-forecast-stepper"),
  resetForecastDecrease: document.querySelector("#reset-forecast-decrease"),
  resetForecastDays: document.querySelector("#reset-forecast-days"),
  resetForecastIncrease: document.querySelector("#reset-forecast-increase"),
  seriesLegend: document.querySelector("#series-legend"),
  tableBody: document.querySelector("#usage-table-body"),
  tablePanel: document.querySelector(".table-panel"),
  tableDescription: document.querySelector("#table-description"),
  refreshButton: document.querySelector("#refresh-button"),
  tableToggleButton: document.querySelector("#table-toggle-button"),
  tablePagination: document.querySelector("#table-pagination"),
  tablePreviousButton: document.querySelector("#table-previous-button"),
  tableNextButton: document.querySelector("#table-next-button"),
  tablePageLabel: document.querySelector("#table-page-label"),
  adminActionsHeader: document.querySelector("#admin-action-header"),
  adminLoginButton: document.querySelector("#admin-login-button"),
  adminLogoutButton: document.querySelector("#admin-logout-button"),
  setupDialog: document.querySelector("#admin-setup-dialog"),
  setupForm: document.querySelector("#admin-setup-form"),
  setupPassword: document.querySelector("#setup-password"),
  setupPasswordConfirm: document.querySelector("#setup-password-confirm"),
  setupSubmitButton: document.querySelector("#setup-submit-button"),
  loginDialog: document.querySelector("#admin-login-dialog"),
  loginForm: document.querySelector("#admin-login-form"),
  loginPassword: document.querySelector("#login-password"),
  loginSubmitButton: document.querySelector("#login-submit-button"),
  addButton: document.querySelector("#add-button"),
  addDialog: document.querySelector("#add-dialog"),
  addForm: document.querySelector("#add-form"),
  addSubmitButton: document.querySelector("#add-submit-button"),
  addUsageType: document.querySelector('[name="usageType"]'),
  fieldRecordedAt: document.querySelector("#field-recorded-at"),
  addUsedPercent: document.querySelector('[name="usedPercent"]'),
  toast: document.querySelector("#toast"),
  deployInfo: document.querySelector("#deploy-info")
};

let toastTimer;
let swipeStart = null;
let pinnedNoteMarkerId = null;
let manualEstimateRequestId = 0;
let manualEstimateEditVersion = 0;
let lastAutoEstimatedValue = null;

function applyTheme() {
  document.documentElement.dataset.theme = currentTheme;
  elements.themeSelect.value = currentTheme;
}

function applyLanguage() {
  const setText = (selector, value) => {
    const element = document.querySelector(selector);
    if (element) element.textContent = value;
  };
  const setLabel = (controlSelector, value) => {
    const control = document.querySelector(controlSelector);
    const label = control?.closest("label");
    const textNode = label && [...label.childNodes].find((node) => node.nodeType === Node.TEXT_NODE);
    if (textNode) textNode.nodeValue = `${value} `;
  };

  document.documentElement.lang = currentLanguage;
  document.title = t("pageTitle");
  renderDeployInfo();
  elements.languageSelect.value = currentLanguage;
  elements.languageSelect.setAttribute("aria-label", t("language"));
  setText("h1", t("appTitle"));
  setText(".title-description", t("description"));
  setText("#connection-status", t("checking"));
  setText("#admin-login-button", t("adminLogin"));
  setText("#admin-logout-button", t("adminLogout"));
  setText("#add-button", t("addUsage"));
  document.querySelector(".range-panel")?.setAttribute("aria-label", t("range"));
  document.querySelector("#scale-selector")?.setAttribute("aria-label", t("range"));
  const scaleUnits = { "1h": t("hour"), "6h": t("hours"), "12h": t("hours"), "1d": t("day"), "2d": t("days"), "4d": t("days"), "1w": t("week"), "2w": t("weeks"), "4w": t("weeks") };
  Object.entries(SCALES).forEach(([key, scale]) => {
    scale.label = `${key.replace(/[a-z]/g, "")} ${scaleUnits[key]}`;
    const button = document.querySelector(`[data-scale="${key}"]`);
    if (button) button.textContent = scale.label;
  });
  updateAppliedRangeLabel();
  SERIES_META["5h"].label = t("fiveHour");
  SERIES_META.week.label = t("weekly");
  SERIES_META.credit.label = { en: "Credits", ko: "크레딧", ja: "クレジット" }[currentLanguage];
  METRICS.percent.label = t("utilization");
  elements.previousButton.setAttribute("aria-label", t("previous"));
  elements.nextButton.setAttribute("aria-label", t("next"));
  setText("#range-subtitle", t("swipePrevious"));
  document.querySelector(".summary-grid")?.setAttribute("aria-label", t("summary"));
  setText(".summary-card-5h .summary-label", "");
  document.querySelector(".summary-card-5h .summary-label")?.insertAdjacentHTML("afterbegin", `<i class="series-dot series-dot-5h"></i>${t("fiveHour")} ${t("current")}`);
  setText(".summary-card-week .summary-label", "");
  document.querySelector(".summary-card-week .summary-label")?.insertAdjacentHTML("afterbegin", `<i class="series-dot series-dot-week"></i>${t("weekly")} ${t("current")}`);
  setText(".summary-card:nth-child(3) > span", `${t("fiveHour")} ${t("change")}`);
  setText(".summary-card:nth-child(4) > span", `${t("weekly")} ${t("change")}`);
  setText("#summary-5h-detail", t("noData"));
  setText("#summary-week-detail", t("noData"));
  setText("#change-5h-detail", `0 ${t("refreshes")}`);
  setText("#change-week-detail", `0 ${t("refreshes")}`);
  document.querySelector("#series-legend")?.setAttribute("aria-label", t("series"));
  document.querySelector('[data-series-toggle="5h"]')?.replaceChildren(document.createElement("i"));
  document.querySelector('[data-series-toggle="5h"] i')?.classList.add("series-dot", "series-dot-5h");
  document.querySelector('[data-series-toggle="5h"]')?.append(t("fiveHour"));
  document.querySelector('[data-series-toggle="week"]')?.replaceChildren(document.createElement("i"));
  document.querySelector('[data-series-toggle="week"] i')?.classList.add("series-dot", "series-dot-week");
  document.querySelector('[data-series-toggle="week"]')?.append(t("weekly"));
  document.querySelector("#usage-chart")?.setAttribute("aria-label", t("chartAria"));
  updateChartModeToggle();
  updateResetForecastToggle();
  setText("#chart-empty", t("chartEmpty"));
  setText(".table-panel h2", t("tableTitle"));
  setText("#table-description", t("tableDescription"));
  setText("#refresh-button", t("refresh"));
  document.querySelectorAll(".table-panel thead th").forEach((header, index) => {
    header.textContent = [t("type"), t("measuredAt"), t("utilization"), t("source"), t("note"), t("admin")][index] || header.textContent;
  });
  elements.tableToggleButton.textContent = state.tableExpanded ? "⌃" : "⌄";
  elements.tableToggleButton.setAttribute("aria-label", state.tableExpanded ? t("collapse") : t("expand"));
  elements.tableToggleButton.title = state.tableExpanded ? t("collapse") : t("expand");
  setText("#table-previous-button", t("previous"));
  setText("#table-next-button", t("next"));

  const eyebrowTexts = [t("setupEyebrow"), t("adminFeatures"), t("manualEntry")];
  const dialogTitles = [t("setupTitle"), t("loginTitle"), t("addTitle")];
  document.querySelectorAll("dialog .dialog-heading .eyebrow").forEach((element, index) => { element.textContent = eyebrowTexts[index]; });
  document.querySelectorAll("dialog .dialog-heading h2").forEach((element, index) => { element.textContent = dialogTitles[index]; });
  document.querySelectorAll("dialog .dialog-help").forEach((element, index) => { element.textContent = index === 0 ? t("setupHelp") : t("loginHelp"); });
  setText(".security-notice", t("security"));
  setLabel("#setup-password", t("newPassword"));
  setLabel("#setup-password-confirm", t("confirmPassword"));
  setLabel("#login-password", t("password"));
  setLabel('[name="usageType"]', t("usageType"));
  setLabel("#field-recorded-at", t("measuredTime"));
  setLabel('[name="usedPercent"]', t("usagePercent"));
  setLabel('[name="source"]', t("source"));
  setLabel('[name="note"]', t("note"));
  document.querySelector('[name="usedPercent"]')?.setAttribute("placeholder", t("placeholderPercent"));
  document.querySelector('[name="note"]')?.setAttribute("placeholder", t("optional"));
  document.querySelectorAll("[data-close-dialog]").forEach((button) => { button.setAttribute("aria-label", t("close")); });
  setText("#setup-submit-button", t("savePassword"));
  setText("#login-submit-button", t("login"));
  setText("#add-submit-button", t("save"));
  document.querySelectorAll(".dialog-actions [data-close-dialog]").forEach((button) => { button.textContent = t("cancel"); });
}

initialize();

async function initialize() {
  applyTheme();
  applyLanguage();
  bindEvents();
  updateScaleButtons();
  updateLegendButtons();
  updateAdminUi();
  loadDeployInfo();

  await Promise.allSettled([
    refreshAdminStatus({ autoPrompt: true, quiet: true }),
    checkHealth()
  ]);
  await loadUsage();

  const untilExpiry = CREDIT_END * 1000 - Date.now();
  if (untilExpiry > 0 && untilExpiry <= 2147483647) window.setTimeout(renderChart, untilExpiry);

  window.setInterval(() => {
    if (state.page === 0 && !document.hidden) loadUsage({ quiet: true });
  }, 60_000);

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) refreshAdminStatus({ quiet: true });
  });
}

async function loadDeployInfo() {
  if (!elements.deployInfo) return;

  try {
    const response = await fetch("/deploy-info.json", { cache: "no-store" });
    if (!response.ok) throw new Error("Deployment information unavailable");

    const info = await response.json();
    const deployedAt = new Date(info.deployedAt);
    if (Number.isNaN(deployedAt.getTime())) throw new Error("Invalid deployment date");

    const pad = (value) => String(value).padStart(2, "0");
    const localDate = [
      deployedAt.getFullYear(),
      pad(deployedAt.getMonth() + 1),
      pad(deployedAt.getDate())
    ].join(". ");
    const localTime = [
      pad(deployedAt.getHours()),
      pad(deployedAt.getMinutes()),
      pad(deployedAt.getSeconds())
    ].join(":");

    state.deployInfo = { ...info, deployedAt };
    queueMicrotask(renderDeployInfo);

    elements.deployInfo.textContent =
      `Deployed: ${localDate}. ${localTime} · Commit: ${info.commitSha} · Run: #${info.runNumber}`;
  } catch {
    elements.deployInfo.textContent = "Deployment information unavailable";
  }
}

function renderDeployInfo() {
  if (!elements.deployInfo || !state.deployInfo) return;

  const formattedDate = new Intl.DateTimeFormat(LANGUAGE_LOCALES[currentLanguage], {
    year: "numeric",
    month: currentLanguage === "en" ? "short" : "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit"
  }).format(state.deployInfo.deployedAt);

  elements.deployInfo.textContent =
    `${t("deployed")}: ${formattedDate} · ${t("commit")}: ${state.deployInfo.commitSha} · ${t("run")}: #${state.deployInfo.runNumber}`;
}

function bindEvents() {
  elements.languageSelect.addEventListener("change", () => {
    currentLanguage = elements.languageSelect.value;
    localStorage.setItem(LANGUAGE_STORAGE_KEY, currentLanguage);
    applyLanguage();
    renderRange(state.data?.range || calculateRange());
    applyLanguage();
    renderSummary();
    renderChart();
    renderTable();
  });

  elements.themeSelect.addEventListener("change", () => {
    currentTheme = elements.themeSelect.value;
    localStorage.setItem(THEME_STORAGE_KEY, currentTheme);
    applyTheme();
  });

  elements.scaleSelector.addEventListener("click", (event) => {
    const button = event.target.closest("[data-scale]");
    if (!button || !SCALES[button.dataset.scale]) return;

    state.scale = button.dataset.scale;
    state.page = 0;
    updateScaleButtons();
    loadUsage();
  });

  elements.previousButton.addEventListener("click", navigateOlder);
  elements.nextButton.addEventListener("click", navigateNewer);
  elements.refreshButton.addEventListener("click", () => loadUsage());

  elements.chartModeToggle.addEventListener("click", () => {
    state.smoothChart = !state.smoothChart;
    writeCookie(SMOOTH_CHART_COOKIE, state.smoothChart ? "1" : "0");
    updateChartModeToggle();
    renderChart();
  });

  elements.resetForecastToggle.addEventListener("click", () => {
    state.resetForecast = !state.resetForecast;
    state.resetForecastDays = resolveResetForecastDays(
      state.resetForecast,
      state.resetForecastDays,
      {
        defaultDays: RESET_FORECAST_DEFAULT_DAYS,
        minDays: RESET_FORECAST_MIN_DAYS,
        maxDays: RESET_FORECAST_MAX_DAYS
      }
    );
    writeCookie(RESET_FORECAST_COOKIE, state.resetForecast ? "1" : "0");
    if (state.resetForecast) {
      localStorage.setItem(RESET_FORECAST_DAYS_STORAGE_KEY, String(state.resetForecastDays));
    } else {
      localStorage.removeItem(RESET_FORECAST_DAYS_STORAGE_KEY);
    }
    updateResetForecastToggle();
    renderChart();
  });

  elements.resetForecastDecrease.addEventListener("click", () => adjustResetForecastDays(-1));
  elements.resetForecastIncrease.addEventListener("click", () => adjustResetForecastDays(1));


  elements.seriesLegend.addEventListener("click", (event) => {
    const button = event.target.closest("[data-series-toggle]");
    if (!button) return;

    const usageType = button.dataset.seriesToggle;
    if (state.visibleTypes.has(usageType)) state.visibleTypes.delete(usageType);
    else state.visibleTypes.add(usageType);

    updateLegendButtons();
    syncUrl();
    renderChart();
  });

  elements.adminLoginButton.addEventListener("click", openAdminDialog);
  elements.adminLogoutButton.addEventListener("click", submitAdminLogout);
  elements.setupForm.addEventListener("submit", submitAdminSetup);
  elements.loginForm.addEventListener("submit", submitAdminLogin);

  elements.addButton.addEventListener("click", () => {
    if (!requireAdminSession()) return;
    elements.addForm.reset();
    lastAutoEstimatedValue = null;
    elements.fieldRecordedAt.value = toLocalDateTimeInput(new Date());
    elements.addDialog.showModal();
    updateManualUsageEstimate();
  });

  elements.addUsageType.addEventListener("change", updateManualUsageEstimate);
  elements.fieldRecordedAt.addEventListener("change", updateManualUsageEstimate);
  elements.addUsedPercent.addEventListener("input", () => {
    manualEstimateEditVersion += 1;
    lastAutoEstimatedValue = null;
  });
  elements.addDialog.addEventListener("close", () => {
    manualEstimateRequestId += 1;
    lastAutoEstimatedValue = null;
  });

  document.querySelectorAll("[data-close-dialog]").forEach((button) => {
    button.addEventListener("click", () => button.closest("dialog").close());
  });

  elements.addForm.addEventListener("submit", submitManualUsage);

  elements.tableBody.addEventListener("click", async (event) => {
    const saveButton = event.target.closest("[data-save-note-id]");
    if (saveButton) {
      const input = elements.tableBody.querySelector(
        `[data-note-input-id="${saveButton.dataset.saveNoteId}"]`
      );
      if (input) await saveEntryNote(Number(saveButton.dataset.saveNoteId), input, saveButton);
      return;
    }

    const deleteButton = event.target.closest("[data-delete-id]");
    if (!deleteButton) return;
    await deleteEntry(
      Number(deleteButton.dataset.deleteId),
      deleteButton.dataset.usageType,
      deleteButton.dataset.recordedAt
    );
  });

  elements.tableBody.addEventListener("input", (event) => {
    const input = event.target.closest("[data-note-input-id]");
    if (!input) return;
    const saveButton = elements.tableBody.querySelector(
      `[data-save-note-id="${input.dataset.noteInputId}"]`
    );
    if (saveButton) saveButton.disabled = input.value.trim() === input.dataset.originalNote;
  });

  elements.tableBody.addEventListener("keydown", (event) => {
    const input = event.target.closest("[data-note-input-id]");
    if (!input) return;
    const saveButton = elements.tableBody.querySelector(
      `[data-save-note-id="${input.dataset.noteInputId}"]`
    );
    if (event.key === "Enter") {
      event.preventDefault();
      if (saveButton && !saveButton.disabled) saveButton.click();
    } else if (event.key === "Escape") {
      input.value = input.dataset.originalNote;
      if (saveButton) saveButton.disabled = true;
      input.blur();
    }
  });

  elements.tableToggleButton.addEventListener("click", toggleTableExpanded);
  elements.tablePreviousButton.addEventListener("click", () => loadTablePage(state.tablePage - 1));
  elements.tableNextButton.addEventListener("click", () => loadTablePage(state.tablePage + 1));

  elements.chart.addEventListener("pointermove", updateChartTooltip);
  elements.chart.addEventListener("pointerleave", () => {
    if (!pinnedNoteMarkerId) hideChartTooltip();
  });
  elements.chart.addEventListener("focusin", (event) => {
    const marker = event.target.closest?.("[data-note-marker-id]");
    if (marker) showNoteTooltip(marker);
  });
  elements.chart.addEventListener("focusout", () => {
    if (!pinnedNoteMarkerId) hideChartTooltip();
  });
  elements.chart.addEventListener("click", (event) => {
    const marker = event.target.closest?.("[data-note-marker-id]");
    if (!marker) return;
    event.preventDefault();
    event.stopPropagation();
    togglePinnedNoteTooltip(marker);
  });
  elements.chart.addEventListener("keydown", (event) => {
    const marker = event.target.closest?.("[data-note-marker-id]");
    if (!marker) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      togglePinnedNoteTooltip(marker);
    } else if (event.key === "Escape") {
      pinnedNoteMarkerId = null;
      hideChartTooltip();
      marker.blur();
    }
  });
  document.addEventListener("click", () => {
    if (!pinnedNoteMarkerId) return;
    pinnedNoteMarkerId = null;
    hideChartTooltip();
  });

  elements.chartCard.addEventListener(
    "touchstart",
    (event) => {
      const touch = event.changedTouches[0];
      swipeStart = { x: touch.clientX, y: touch.clientY };
    },
    { passive: true }
  );

  elements.chartCard.addEventListener(
    "touchend",
    (event) => {
      if (!swipeStart) return;
      const touch = event.changedTouches[0];
      const deltaX = touch.clientX - swipeStart.x;
      const deltaY = touch.clientY - swipeStart.y;
      swipeStart = null;

      if (Math.abs(deltaX) < 60 || Math.abs(deltaX) < Math.abs(deltaY) * 1.35) return;
      if (deltaX < 0) navigateOlder();
      else navigateNewer();
    },
    { passive: true }
  );

  window.addEventListener("resize", () => {
    pinnedNoteMarkerId = null;
    hideChartTooltip();
  });
}

function navigateOlder() {
  if (state.loading) return;
  state.page += 1;
  loadUsage();
}

function navigateNewer() {
  if (state.loading || state.page === 0) return;
  state.page -= 1;
  loadUsage();
}

function calculateRange() {
  const scale = SCALES[state.scale];
  const now = Math.floor(Date.now() / 1000);
  const end = now - state.page * scale.seconds;
  return {
    start: end - scale.seconds,
    end,
    bucket: scale.bucket
  };
}

async function loadUsage({ quiet = false } = {}) {
  if (state.loading) return;
  state.loading = true;
  setControlsDisabled(true);

  const range = calculateRange();
  renderRange(range);
  applyLanguage();
  syncUrl();

  try {
    const query = new URLSearchParams({
      start: String(range.start),
      end: String(range.end),
      bucket: String(range.bucket)
    });

    const response = await fetch(`/api/usage?${query}`, {
      headers: { Accept: "application/json" },
      cache: "no-store"
    });

    const result = await response.json();
    if (!response.ok) throw new Error(result.message || "조회에 실패했습니다.");

    state.data = result;
    state.tableEntries = result.entries || [];
    state.tableTotalCount = result.totalCount || 0;
    state.tablePage = 0;
    state.tableExpanded = false;
    updateLegendButtons();
    renderSummary();
    renderChart();
    renderTable();
    setConnectionStatus(true, "D1 연결됨");
  } catch (error) {
    setConnectionStatus(false, "연결 오류");
    if (!quiet) showToast(error.message, true);
    renderLoadError(error.message);
  } finally {
    state.loading = false;
    setControlsDisabled(false);
  }
}

async function checkHealth() {
  try {
    const response = await fetch("/api/health", { cache: "no-store" });
    if (!response.ok) throw new Error();
    setConnectionStatus(true, "D1 연결됨");
  } catch {
    setConnectionStatus(false, "설정 확인 필요");
  }
}

async function toggleTableExpanded() {
  if (state.tableLoading) return;

  state.tableExpanded = !state.tableExpanded;
  if (state.tableExpanded) {
    await loadTablePage(0);
  } else {
    state.tableEntries = state.data?.entries || [];
    state.tablePage = 0;
    renderTable();
  }
}

async function loadTablePage(page) {
  if (state.tableLoading || !state.data || page < 0) return;

  const offset = page * 100;
  if (offset >= state.tableTotalCount && state.tableTotalCount > 0) return;

  state.tableLoading = true;
  elements.tableToggleButton.disabled = true;
  elements.tablePreviousButton.disabled = true;
  elements.tableNextButton.disabled = true;

  try {
    const { start, end } = state.data.range;
    const query = new URLSearchParams({
      start: String(start),
      end: String(end),
      offset: String(offset),
      limit: "100"
    });
    const response = await fetch(`/api/usage/entries?${query}`, {
      headers: { Accept: "application/json" },
      cache: "no-store"
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.message || "Unable to load table records.");

    state.tableEntries = result.entries || [];
    state.tablePage = page;
    state.tableTotalCount = result.totalCount || 0;
    renderTable();
  } catch (error) {
    showToast(error.message, true);
  } finally {
    state.tableLoading = false;
    elements.tableToggleButton.disabled = false;
    renderTable();
  }
}


async function refreshAdminStatus({ autoPrompt = false, quiet = false } = {}) {
  let loaded = false;
  try {
    const response = await fetch("/api/admin/status", {
      credentials: "same-origin",
      cache: "no-store"
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.message || "관리자 상태 확인에 실패했습니다.");

    state.adminConfigured = Boolean(result.configured);
    state.adminAuthenticated = Boolean(result.authenticated);
    loaded = true;
  } catch (error) {
    state.adminAuthenticated = false;
    if (!quiet) showToast(error.message, true);
  } finally {
    updateAdminUi();
    if (state.data) renderTable();
  }

  if (loaded && autoPrompt && !state.adminConfigured && !elements.setupDialog.open) {
    elements.setupForm.reset();
    elements.setupDialog.showModal();
    window.setTimeout(() => elements.setupPassword.focus(), 0);
  }
  return loaded;
}

function openAdminDialog() {
  if (state.authLoading || state.adminAuthenticated) return;

  if (!state.adminConfigured) {
    elements.setupForm.reset();
    if (!elements.setupDialog.open) elements.setupDialog.showModal();
    window.setTimeout(() => elements.setupPassword.focus(), 0);
    return;
  }

  elements.loginForm.reset();
  if (!elements.loginDialog.open) elements.loginDialog.showModal();
  window.setTimeout(() => elements.loginPassword.focus(), 0);
}

async function submitAdminSetup(event) {
  event.preventDefault();
  const password = elements.setupPassword.value;
  const confirmation = elements.setupPasswordConfirm.value;

  if (password !== confirmation) {
    showToast("비밀번호 확인 값이 일치하지 않습니다.", true);
    elements.setupPasswordConfirm.focus();
    return;
  }
  if (password.length < 10) {
    showToast("비밀번호는 10자 이상이어야 합니다.", true);
    elements.setupPassword.focus();
    return;
  }

  state.authLoading = true;
  elements.setupSubmitButton.disabled = true;
  try {
    const response = await fetch("/api/admin/setup", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password })
    });
    const result = await response.json();
    if (!response.ok) {
      if (response.status === 409) {
        state.adminConfigured = true;
        elements.setupDialog.close();
        elements.loginForm.reset();
        if (!elements.loginDialog.open) elements.loginDialog.showModal();
        window.setTimeout(() => elements.loginPassword.focus(), 0);
      }
      throw new Error(result.message || "비밀번호 설정에 실패했습니다.");
    }

    state.adminConfigured = true;
    state.adminAuthenticated = true;
    elements.setupDialog.close();
    updateAdminUi();
    renderTable();
    showToast("관리자 비밀번호를 설정하고 로그인했습니다.");
  } catch (error) {
    showToast(error.message, true);
  } finally {
    state.authLoading = false;
    elements.setupSubmitButton.disabled = false;
  }
}

async function submitAdminLogin(event) {
  event.preventDefault();
  const password = elements.loginPassword.value;

  state.authLoading = true;
  elements.loginSubmitButton.disabled = true;
  try {
    const response = await fetch("/api/admin/login", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password })
    });
    const result = await response.json();
    if (!response.ok) {
      if (response.status === 409) {
        state.adminConfigured = false;
        elements.loginDialog.close();
        elements.setupForm.reset();
        if (!elements.setupDialog.open) elements.setupDialog.showModal();
        window.setTimeout(() => elements.setupPassword.focus(), 0);
      }
      throw new Error(result.message || "로그인에 실패했습니다.");
    }

    state.adminConfigured = true;
    state.adminAuthenticated = true;
    elements.loginDialog.close();
    elements.loginForm.reset();
    updateAdminUi();
    renderTable();
    showToast("관리자로 로그인했습니다.");
  } catch (error) {
    showToast(error.message, true);
    elements.loginPassword.select();
  } finally {
    state.authLoading = false;
    elements.loginSubmitButton.disabled = false;
  }
}

async function submitAdminLogout() {
  if (state.authLoading) return;
  state.authLoading = true;
  elements.adminLogoutButton.disabled = true;
  try {
    const response = await fetch("/api/admin/logout", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: "{}"
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.message || "로그아웃에 실패했습니다.");

    state.adminAuthenticated = false;
    updateAdminUi();
    renderTable();
    showToast("로그아웃했습니다.");
  } catch (error) {
    showToast(error.message, true);
  } finally {
    state.authLoading = false;
    elements.adminLogoutButton.disabled = false;
  }
}

async function handleAdminSessionExpired() {
  state.adminAuthenticated = false;
  updateAdminUi();
  renderTable();
  if (elements.addDialog.open) elements.addDialog.close();
  await refreshAdminStatus({ quiet: true });
  showToast("관리자 세션이 만료되었습니다. 다시 로그인하세요.", true);
  openAdminDialog();
}

function requireAdminSession() {
  if (state.adminAuthenticated) return true;
  openAdminDialog();
  showToast(
    state.adminConfigured
      ? "추가·삭제를 위해 관리자 로그인이 필요합니다."
      : "먼저 관리자 비밀번호를 설정하세요.",
    true
  );
  return false;
}

function updateAdminUi() {
  elements.adminLoginButton.textContent = t("adminLogin");
  elements.adminLogoutButton.textContent = t("adminLogout");
  elements.addButton.textContent = t("addUsage");
  elements.adminLoginButton.hidden = state.adminAuthenticated;
  elements.adminLogoutButton.hidden = !state.adminAuthenticated;
  elements.adminActionsHeader.hidden = !state.adminAuthenticated;
  elements.addButton.hidden = !state.adminAuthenticated;
}

function renderRange(range) {
  const format = new Intl.DateTimeFormat(LANGUAGE_LOCALES[currentLanguage], {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });

  elements.rangeTitle.textContent =
    `${format.format(new Date(range.start * 1000))} – ${format.format(new Date(range.end * 1000))}`;

  elements.rangeSubtitle.textContent =
    state.page === 0
      ? `${SCALES[state.scale].label} · 현재 구간 · 두 시계열 동시 조회`
      : `${SCALES[state.scale].label} · 현재보다 ${state.page}구간 이전`;

  elements.nextButton.disabled = state.page === 0 || state.loading;
}

function renderSummary() {
  renderTypeSummary("5h", {
    latest: elements.fiveHourLatest,
    meta: elements.fiveHourMeta,
    change: elements.fiveHourChange,
    count: elements.fiveHourCount
  });

  renderTypeSummary("week", {
    latest: elements.weekLatest,
    meta: elements.weekMeta,
    change: elements.weekChange,
    count: elements.weekCount
  });
}

function renderTypeSummary(usageType, targets) {
  const summary = state.data?.summaries?.[usageType];
  const latest = summary?.latest;

  if (!latest) {
    targets.latest.textContent = "-";
    targets.meta.textContent = "데이터 없음";
    targets.change.textContent = "-";
    targets.count.textContent = "0회 갱신";
    return;
  }

  const percent = utilizationPercent(latest);
  targets.latest.textContent = percent === null ? "-" : `${formatNumber(percent, 1)}%`;
  const carriedText = summary.eventCount === 0 && summary.carriedAtStart ? " · 이전 값 유지" : "";
  targets.meta.textContent = `갱신 ${formatDateTime(latest.recordedAt)}${carriedText}`;
  targets.change.textContent = summary.utilizationChange === null
    ? "-"
    : formatSigned(summary.utilizationChange, "%p", 1);
  targets.count.textContent =
    `${formatNumber(summary.eventCount, 0)}회 갱신` +
    (summary.carriedAtStart ? " · 범위 시작 전 기준점 포함" : "");
}

function renderChart() {
  const metric = METRICS[state.metric];
  const range = state.data?.range || calculateRange();
  const availableTypes = new Set(availableUsageTypes(state.data, USAGE_TYPES));
  const selectedTypes = USAGE_TYPES.filter(
    (usageType) =>
      state.visibleTypes.has(usageType) &&
      (usageType === "week" || availableTypes.has(usageType))
  );

  pinnedNoteMarkerId = null;
  hideChartTooltip();
  elements.seriesLegend.querySelector(".credit-legend")?.remove();

  if (selectedTypes.length === 0) {
    elements.chart.innerHTML = "";
    elements.chartEmpty.textContent = "범례에서 표시할 시계열을 선택하세요.";
    elements.chartEmpty.hidden = false;
    state.chartGeometry = null;
    return;
  }

  const rawSeries = {};
  const allValues = [];

  for (const usageType of selectedTypes) {
    const points = buildMetricPoints(usageType, metric, range);
    rawSeries[usageType] = points;
    for (const point of points) allValues.push(point.value);
  }

  if (allValues.length === 0) {
    elements.chart.innerHTML = "";
    elements.chartEmpty.textContent = `선택한 기간에 ${metric.label} 데이터가 없습니다.`;
    elements.chartEmpty.hidden = false;
    state.chartGeometry = null;
    return;
  }

  elements.chartEmpty.hidden = true;

  const width = 900;
  const height = 340;
  const padding = { left: 68, right: 68, top: 24, bottom: 48 };
  const plotWidth = width - padding.left - padding.right;
  const plotHeight = height - padding.top - padding.bottom;

  const minValue = 0;
  const maxValue = 100;

  const xFor = (timestamp) =>
    padding.left + ((timestamp - range.start) / (range.end - range.start)) * plotWidth;
  const yFor = (value) => {
    const clampedValue = Math.max(minValue, Math.min(maxValue, value));
    return padding.top
      + plotHeight
      - ((clampedValue - minValue) / (maxValue - minValue)) * plotHeight;
  };

  const geometrySeries = {};
  for (const usageType of selectedTypes) {
    geometrySeries[usageType] = rawSeries[usageType].map((point) => ({
      ...point,
      x: xFor(point.timestamp),
      y: yFor(point.value)
    }));
  }

  const credits = selectedTypes.includes("week")
    ? creditSegments(rawSeries.week, buildMetricPoints("credit", metric, range), range)
    : [];
  for (const segment of credits) {
    segment.points = segment.points.map((point) => ({
      ...point, x: xFor(point.timestamp), y: yFor(point.value)
    }));
  }
  if (credits.length) {
    elements.seriesLegend.querySelector('[data-series-toggle="week"]').insertAdjacentHTML(
      "beforeend",
      `<span class="credit-legend"><i class="series-dot dot-credit"></i>${escapeHtml(SERIES_META.credit.label)}</span>`
    );
  }

  state.chartGeometry = {
    credits,
    width,
    height,
    padding,
    plotWidth,
    plotHeight,
    range,
    minValue,
    maxValue,
    metric,
    xFor,
    yFor,
    series: geometrySeries,
    forecasts: state.resetForecast
      ? Object.fromEntries(
          selectedTypes.map((usageType) => [
            usageType,
            buildResetForecasts(rawSeries[usageType], Date.now() / 1000, state.resetForecastDays)
          ])
        )
      : {}
  };

  const gridLines = [];
  for (let index = 0; index <= 4; index += 1) {
    const ratio = index / 4;
    const y = padding.top + ratio * plotHeight;
    const value = maxValue - ratio * (maxValue - minValue);
    gridLines.push(`
      <line class="chart-grid" x1="${padding.left}" y1="${y}" x2="${width - padding.right}" y2="${y}"></line>
      <text class="chart-axis-label" x="${padding.left - 10}" y="${y + 4}" text-anchor="end">${escapeHtml(metric.format(value))}</text>
      <text class="chart-axis-label" x="${width - padding.right + 10}" y="${y + 4}" text-anchor="start">${escapeHtml(metric.format(value))}</text>
    `);
  }

  const timeLabels = [];
  for (let index = 0; index <= 4; index += 1) {
    const ratio = index / 4;
    const timestamp = range.start + ratio * (range.end - range.start);
    const x = padding.left + ratio * plotWidth;
    timeLabels.push(`
      <text class="chart-axis-label" x="${x}" y="${height - 14}" text-anchor="${index === 0 ? "start" : index === 4 ? "end" : "middle"}">
        ${escapeHtml(formatChartTime(timestamp, SCALES[state.scale].seconds))}
      </text>
    `);
  }

  const dateChangeGuides = dateChangeGuideTimestamps(range, state.scale).map((timestamp) => {
    const x = xFor(timestamp);
    return `<line class="chart-grid chart-grid-date-change" x1="${x}" y1="${padding.top}" x2="${x}" y2="${padding.top + plotHeight}"></line>`;
  });

  const seriesMarkup = [];
  const forecastMarkup = [];
  const noteMarkerMarkup = [];
  const totalRealPoints = Object.values(geometrySeries)
    .flat()
    .filter((point) => !point.synthetic).length;
  const showEventDots = !state.smoothChart && totalRealPoints <= 160;

  for (const usageType of selectedTypes) {
    const points = geometrySeries[usageType];
    if (!points.length) continue;

    const suffix = SERIES_META[usageType].cssSuffix;
    if (state.resetForecast) {
      forecastMarkup.push(createForecastMarkup(
        state.chartGeometry.forecasts[usageType] || [],
        suffix,
        xFor,
        yFor,
        range,
        padding.top + plotHeight
      ));
    }
    const path = state.smoothChart
      ? createSmoothResetPath(points, width - padding.right)
      : createStepResetPath(points, width - padding.right);
    seriesMarkup.push(
      `<path class="chart-line chart-line-${suffix}" d="${path}"></path>`
    );

    if (showEventDots) {
      for (const point of points.filter((candidate) => !candidate.synthetic)) {
        const dotRadius = usageType === "5h" ? 1.5 : 3.5;
        seriesMarkup.push(
          `<circle class="chart-event-dot chart-event-dot-${suffix}" cx="${point.x}" cy="${point.y}" r="${dotRadius}"></circle>`
        );
      }
    }

    for (const point of points.filter((candidate) => !candidate.synthetic && candidate.row?.note)) {
      const isTiboReset = isTiboResetNote(point.row);
      const dotRadius = usageType === "5h" ? 1.5 : 3.5;
      const markerRadius = (usageType === "5h" ? 8 : 10.5) * (isTiboReset ? 0.5 : 1);
      const markerY = isTiboReset
        ? point.y + dotRadius + markerRadius + 6
        : point.y - dotRadius - markerRadius - 6;
      const stemStartY = isTiboReset ? -markerRadius : markerRadius;
      const stemEndY = isTiboReset
        ? point.y - markerY + dotRadius
        : point.y - markerY - dotRadius;
      const iconScale = markerRadius / 10;
      const markerContent = isTiboReset
        ? `<text class="chart-note-marker-tibo-text" x="0" y="0" text-anchor="middle" dominant-baseline="central" transform="scale(0.8)">T</text>`
        : `<path class="chart-note-marker-icon" transform="scale(${iconScale})" d="M-4-4h8v6h-4.5L-3 4.5V2h-1z"></path>`;
      noteMarkerMarkup.push(`
        <g class="chart-note-marker chart-note-marker-${suffix}${isTiboReset ? " chart-note-marker-tibo" : ""}" transform="translate(${point.x} ${markerY})"
          tabindex="0" role="button" aria-label="${escapeHtml(`${t("note")}: ${point.row.note}`)}"
          data-note-marker-id="${point.row.id}" data-note-x="${point.x}" data-note-y="${markerY}"
          data-note-radius="${markerRadius}" data-note-usage-type="${escapeHtml(usageType)}"
          data-note-recorded-at="${point.actualRecordedAt}" data-note="${escapeHtml(point.row.note)}">
          <line class="chart-note-marker-stem" x1="0" y1="${stemStartY}" x2="0" y2="${stemEndY}"></line>
          <circle class="chart-note-marker-bg" cx="0" cy="0" r="${markerRadius}"></circle>
          ${markerContent}
        </g>
      `);
    }
  }

  for (const { points, end } of credits) {
    const path = state.smoothChart ? createSmoothResetPath : createStepResetPath;
    seriesMarkup.push(`<path class="chart-line chart-line-credit" d="${path(points, xFor(end))}"></path>`);
    if (showEventDots) {
      for (const point of points.filter((candidate) => !candidate.synthetic)) {
        seriesMarkup.push(`<circle class="chart-event-dot dot-credit" cx="${point.x}" cy="${point.y}" r="3"></circle>`);
      }
    }
  }

  elements.chart.innerHTML = `
    ${gridLines.join("")}
    ${dateChangeGuides.join("")}
    ${timeLabels.join("")}
    ${forecastMarkup.join("")}
    ${seriesMarkup.join("")}
    <line id="chart-hover-line" class="chart-hover-line" y1="${padding.top}" y2="${padding.top + plotHeight}" hidden></line>
    <g id="chart-hover-dots"></g>
    <rect x="${padding.left}" y="${padding.top}" width="${plotWidth}" height="${plotHeight}" fill="transparent"></rect>
    ${noteMarkerMarkup.join("")}
  `;
}

function buildMetricPoints(usageType, metric, range) {
  const points = [];
  const baseline = state.data?.baselines?.[usageType];

  if (baseline) {
    const baselineValue = metric.value(baseline);
    if (Number.isFinite(baselineValue)) {
      points.push({
        usageType,
        timestamp: range.start,
        actualRecordedAt: baseline.recordedAt,
        value: baselineValue,
        row: baseline,
        synthetic: true
      });
    }
  }

  for (const row of state.data?.series?.[usageType] || []) {
    const value = metric.value(row);
    if (!Number.isFinite(value)) continue;
    points.push({
      usageType,
      timestamp: row.recordedAt,
      actualRecordedAt: row.recordedAt,
      value,
      row,
      synthetic: false
    });
  }

  points.sort(
    (left, right) =>
      left.timestamp - right.timestamp ||
      Number(right.synthetic) - Number(left.synthetic) ||
      left.row.id - right.row.id
  );

  return points.filter(
    (point, index) =>
      index === 0 ||
      point.timestamp !== points[index - 1].timestamp ||
      point.row.id !== points[index - 1].row.id ||
      point.synthetic !== points[index - 1].synthetic
  );
}

function createStepResetPath(points, endX) {
  const [first, ...rest] = points;
  if (!first) return "";
  const parts = [`M ${first.x.toFixed(2)} ${first.y.toFixed(2)}`];
  let previous = first;

  for (const point of rest) {
    if (isUsageReset(previous, point)) {
      parts.push(`M ${point.x.toFixed(2)} ${point.y.toFixed(2)}`);
    } else {
      parts.push(`L ${point.x.toFixed(2)} ${previous.y.toFixed(2)}`);
      parts.push(`L ${point.x.toFixed(2)} ${point.y.toFixed(2)}`);
    }
    previous = point;
  }

  const last = points[points.length - 1];
  if (last.x < endX) parts.push(`L ${endX.toFixed(2)} ${last.y.toFixed(2)}`);
  return parts.join(" ");
}

function createSmoothResetPath(points, endX) {
  if (!points.length) return "";

  const segments = [];
  let segment = [points[0]];
  for (const point of points.slice(1)) {
    if (isUsageReset(segment[segment.length - 1], point)) {
      segments.push(segment);
      segment = [point];
    } else {
      segment.push(point);
    }
  }
  segments.push(segment);

  const parts = segments.flatMap(createMonotoneCurveSegment);
  const last = points[points.length - 1];
  if (last.x < endX) parts.push(`L ${endX.toFixed(2)} ${last.y.toFixed(2)}`);
  return parts.join(" ");
}

function createForecastMarkup(forecasts, suffix, xFor, yFor, range, plotBottom) {
  return forecasts.map((forecast) => {
    const visibleStart = Math.max(range.start, forecast.startTimestamp);
    const visibleEnd = Math.min(range.end, forecast.endTimestamp);
    if (visibleEnd <= visibleStart) return "";

    const valueAt = (timestamp) => forecast.startValue +
      ((timestamp - forecast.startTimestamp) / forecast.durationSeconds) * forecast.increase;
    const currentTimestamp = clamp(forecast.currentTimestamp, visibleStart, visibleEnd);
    const startX = xFor(visibleStart);
    const endX = xFor(visibleEnd);
    const currentX = xFor(currentTimestamp);
    const startY = yFor(valueAt(visibleStart));
    const endY = yFor(valueAt(visibleEnd));
    const currentY = yFor(valueAt(currentTimestamp));
    const progressPath = `M ${startX.toFixed(2)} ${plotBottom.toFixed(2)} L ${startX.toFixed(2)} ${startY.toFixed(2)} L ${currentX.toFixed(2)} ${currentY.toFixed(2)} L ${currentX.toFixed(2)} ${plotBottom.toFixed(2)} Z`;
    const futurePath = `M ${currentX.toFixed(2)} ${plotBottom.toFixed(2)} L ${currentX.toFixed(2)} ${currentY.toFixed(2)} L ${endX.toFixed(2)} ${endY.toFixed(2)} L ${endX.toFixed(2)} ${plotBottom.toFixed(2)} Z`;

    return `
      <path class="chart-forecast-area chart-forecast-area-${suffix}" d="${progressPath}"></path>
      ${currentTimestamp < visibleEnd
        ? `<path class="chart-forecast-area chart-forecast-area-future chart-forecast-area-${suffix}" d="${futurePath}"></path>`
        : ""}
    `;
  }).join("");
}

function createMonotoneCurveSegment(points) {
  const first = points[0];
  const parts = [`M ${first.x.toFixed(2)} ${first.y.toFixed(2)}`];
  if (points.length === 1) return parts;

  const slopes = points.slice(0, -1).map((point, index) => {
    const next = points[index + 1];
    const deltaX = next.x - point.x;
    return deltaX > 0 ? (next.y - point.y) / deltaX : 0;
  });
  const tangents = points.map((_, index) => {
    if (index === 0) return slopes[0];
    if (index === points.length - 1) return slopes[slopes.length - 1];
    const before = slopes[index - 1];
    const after = slopes[index];
    if (before === 0 || after === 0 || Math.sign(before) !== Math.sign(after)) return 0;
    return (2 * before * after) / (before + after);
  });

  for (let index = 0; index < points.length - 1; index += 1) {
    const current = points[index];
    const next = points[index + 1];
    const deltaX = next.x - current.x;
    if (deltaX <= 0) {
      parts.push(`L ${next.x.toFixed(2)} ${next.y.toFixed(2)}`);
      continue;
    }
    const handle = deltaX / 3;
    parts.push(
      `C ${(current.x + handle).toFixed(2)} ${(current.y + tangents[index] * handle).toFixed(2)} ` +
      `${(next.x - handle).toFixed(2)} ${(next.y - tangents[index + 1] * handle).toFixed(2)} ` +
      `${next.x.toFixed(2)} ${next.y.toFixed(2)}`
    );
  }

  return parts;
}

function isUsageReset(previous, current) {
  if (isResetNote(current?.row)) return true;

  const previousProgress = usageProgress(previous?.row);
  const currentProgress = usageProgress(current?.row);
  if (!Number.isFinite(previousProgress) || !Number.isFinite(currentProgress)) return false;
  return currentProgress < previousProgress - 0.000000001;
}

function usageProgress(row) {
  if (!row || row.usedPercent === null || row.usedPercent === undefined) return null;
  return row.usedPercent;
}

function updateChartTooltip(event) {
  const geometry = state.chartGeometry;
  if (!geometry) return;

  const noteMarker = event.target.closest?.("[data-note-marker-id]");
  if (noteMarker) {
    showNoteTooltip(noteMarker);
    return;
  }
  if (pinnedNoteMarkerId) return;

  const bounds = elements.chart.getBoundingClientRect();
  const rawSvgX = ((event.clientX - bounds.left) / bounds.width) * geometry.width;
  const svgX = clamp(
    rawSvgX,
    geometry.padding.left,
    geometry.width - geometry.padding.right
  );
  const timestamp =
    geometry.range.start +
    ((svgX - geometry.padding.left) / geometry.plotWidth) *
      (geometry.range.end - geometry.range.start);

  const active = [];
  for (const usageType of USAGE_TYPES) {
    if (!state.visibleTypes.has(usageType)) continue;
    const point = findChartPointAtTimestamp(geometry.series[usageType] || [], timestamp);
    if (point) active.push(point);
  }

  const segment = geometry.credits.find(({ points, end }) =>
    timestamp >= points[0].timestamp && timestamp < end
  );
  const credit = segment && findChartPointAtTimestamp(segment.points, timestamp);
  if (credit) active.push(credit);

  if (active.length === 0) {
    hideChartTooltip();
    return;
  }

  const hoverLine = elements.chart.querySelector("#chart-hover-line");
  const hoverDots = elements.chart.querySelector("#chart-hover-dots");
  if (!hoverLine || !hoverDots) return;

  hoverLine.hidden = false;
  hoverLine.setAttribute("x1", String(svgX));
  hoverLine.setAttribute("x2", String(svgX));
  hoverDots.innerHTML = active
    .map((point) => {
      const suffix = SERIES_META[point.usageType].cssSuffix;
      const dotRadius = point.usageType === "5h" ? 2 : 5;
      return `<circle class="chart-hover-dot chart-hover-dot-${suffix}" cx="${svgX}" cy="${point.y}" r="${dotRadius}"></circle>`;
    })
    .join("");

  elements.chartTooltip.innerHTML = `
    <span class="tooltip-time">${escapeHtml(formatFullDateTime(timestamp))}</span>
    ${active
      .map((point) => {
        const meta = SERIES_META[point.usageType];
        return `
          <div class="tooltip-series-row">
            <i class="series-dot dot-${meta.cssSuffix}"></i>
            <strong>${escapeHtml(meta.label)}</strong>
            <span>${escapeHtml(formatMeasurement(point.row))}</span>
            <small>${escapeHtml(`마지막 갱신 ${formatFullDateTime(point.actualRecordedAt)}`)}</small>
          </div>
        `;
      })
      .join("")}
  `;
  elements.chartTooltip.hidden = false;

  const tooltipWidth = elements.chartTooltip.offsetWidth;
  const tooltipHeight = elements.chartTooltip.offsetHeight;
  const localX = (svgX / geometry.width) * bounds.width;
  const activeY = Math.min(...active.map((point) => point.y));
  const localY = (activeY / geometry.height) * bounds.height;

  const left =
    localX + tooltipWidth + 20 < bounds.width
      ? localX + 12
      : localX - tooltipWidth - 12;
  const top = clamp(localY - tooltipHeight - 12, 8, bounds.height - tooltipHeight - 8);

  elements.chartTooltip.style.left = `${Math.max(8, left)}px`;
  elements.chartTooltip.style.top = `${top}px`;
}

function togglePinnedNoteTooltip(marker) {
  const markerId = marker.dataset.noteMarkerId;
  if (pinnedNoteMarkerId === markerId) {
    pinnedNoteMarkerId = null;
    hideChartTooltip();
    return;
  }
  pinnedNoteMarkerId = markerId;
  showNoteTooltip(marker);
}

function showNoteTooltip(marker) {
  const geometry = state.chartGeometry;
  if (!geometry) return;

  const usageType = marker.dataset.noteUsageType;
  const meta = SERIES_META[usageType] || SERIES_META["5h"];
  const recordedAt = Number(marker.dataset.noteRecordedAt);
  const svgX = Number(marker.dataset.noteX);
  const svgY = Number(marker.dataset.noteY);
  const markerRadius = Number(marker.dataset.noteRadius);
  const bounds = elements.chart.getBoundingClientRect();
  const hoverLine = elements.chart.querySelector("#chart-hover-line");
  const hoverDots = elements.chart.querySelector("#chart-hover-dots");
  if (hoverLine) hoverLine.hidden = true;
  if (hoverDots) hoverDots.innerHTML = "";

  elements.chartTooltip.innerHTML = `
    <span class="tooltip-time">${escapeHtml(`${meta.label} · ${formatFullDateTime(recordedAt)}`)}</span>
    <div class="chart-note-tooltip-content">${escapeHtml(marker.dataset.note)}</div>
  `;
  elements.chartTooltip.hidden = false;

  const tooltipWidth = elements.chartTooltip.offsetWidth;
  const tooltipHeight = elements.chartTooltip.offsetHeight;
  const localX = (svgX / geometry.width) * bounds.width;
  const localY = (svgY / geometry.height) * bounds.height;
  const localRadius = (markerRadius / geometry.height) * bounds.height;
  const left = clamp(localX - tooltipWidth / 2, 8, bounds.width - tooltipWidth - 8);
  const spaceAbove = localY - localRadius - 10;
  const top = spaceAbove >= tooltipHeight + 8
    ? spaceAbove - tooltipHeight
    : localY + localRadius + 10;

  elements.chartTooltip.style.left = `${left}px`;
  elements.chartTooltip.style.top = `${clamp(top, 8, bounds.height - tooltipHeight - 8)}px`;
}

function findChartPointAtTimestamp(points, timestamp) {
  if (!points.length || timestamp < points[0].timestamp) return null;

  for (let index = 0; index < points.length; index += 1) {
    const current = points[index];
    const next = points[index + 1];

    if (Math.abs(timestamp - current.timestamp) < 0.000001) return current;
    if (!next) return current;
    if (timestamp >= next.timestamp) continue;
    if (isUsageReset(current, next)) return null;

    return current;
  }

  return points[points.length - 1] || null;
}

function hideChartTooltip() {
  elements.chartTooltip.hidden = true;
  const hoverLine = elements.chart.querySelector("#chart-hover-line");
  const hoverDots = elements.chart.querySelector("#chart-hover-dots");
  if (hoverLine) hoverLine.hidden = true;
  if (hoverDots) hoverDots.innerHTML = "";
}

function renderTable() {
  const allEntries = state.tableEntries || state.data?.entries || [];
  const entries = state.tableExpanded ? allEntries : allEntries.slice(0, 5);
  const balanceLabel = { en: "Balance", ko: "잔여량", ja: "残高" }[currentLanguage];
  document.querySelector(".table-panel thead th:nth-child(3)").textContent =
    entries.some(row => row.usageType === "credit")
      ? `${t("utilization")} / ${balanceLabel}` : t("utilization");
  const total = state.tableTotalCount || state.data?.totalCount || 0;
  const fiveHourCount = state.data?.counts?.["5h"] || 0;
  const weekCount = state.data?.counts?.week || 0;
  const columnCount = state.adminAuthenticated ? 6 : 5;

  elements.tablePanel.classList.toggle("is-collapsed", !state.tableExpanded);
  elements.tableDescription.hidden = !state.tableExpanded;
  elements.refreshButton.hidden = !state.tableExpanded;

  elements.tableDescription.textContent = state.data?.entriesTruncated
    ? `전체 ${formatNumber(total, 0)}건(5시간 ${formatNumber(fiveHourCount, 0)} · 주간 ${formatNumber(weekCount, 0)}) 중 최근 300건을 표시합니다.`
    : `전체 ${formatNumber(total, 0)}건 · 5시간 ${formatNumber(fiveHourCount, 0)}건 · 주간 ${formatNumber(weekCount, 0)}건`;

  if (state.tableExpanded) {
    const tableSummary = {
      en: `${formatNumber(total, 0)} records · ${formatNumber(fiveHourCount, 0)} 5-hour · ${formatNumber(weekCount, 0)} weekly`,
      ko: `전체 ${formatNumber(total, 0)}건 · 5시간 ${formatNumber(fiveHourCount, 0)}건 · 주간 ${formatNumber(weekCount, 0)}건`,
      ja: `全${formatNumber(total, 0)}件 · 5時間 ${formatNumber(fiveHourCount, 0)}件 · 週間 ${formatNumber(weekCount, 0)}件`
    };
    elements.tableDescription.textContent = tableSummary[currentLanguage];
    if (state.data?.counts?.credit) {
      elements.tableDescription.textContent += ` · ${SERIES_META.credit.label} ${formatNumber(state.data.counts.credit, 0)}`;
    }
  }

  if (!entries.length) {
    elements.tableBody.innerHTML =
      `<tr class="empty-row"><td colspan="${columnCount}">이 기간에는 변경 기록이 없습니다. 범위 시작 전 값은 그래프의 기준점으로 사용될 수 있습니다.</td></tr>`;
    return;
  }

  elements.tableBody.innerHTML = entries
    .map((row) => {
      const meta = SERIES_META[row.usageType] || SERIES_META["5h"];
      const adminCell = state.adminAuthenticated
        ? `<td><div class="admin-row-actions"><button class="note-save-button" type="button" data-save-note-id="${row.id}" disabled>${escapeHtml(t("save"))}</button><button class="delete-button" type="button" data-delete-id="${row.id}" data-usage-type="${escapeHtml(row.usageType)}" data-recorded-at="${row.recordedAt}">${escapeHtml(t("delete"))}</button></div></td>`
        : "";
      const noteCell = state.adminAuthenticated
        ? `<td class="note-cell note-cell-editable"><input class="note-input" type="text" maxlength="1000" value="${escapeHtml(row.note || "")}" placeholder="${escapeHtml(t("notePlaceholder"))}" aria-label="${escapeHtml(t("note"))}" data-note-input-id="${row.id}" data-original-note="${escapeHtml(row.note || "")}"></td>`
        : `<td class="note-cell" title="${escapeHtml(row.note || "")}">${escapeHtml(row.note || "-")}</td>`;

      return `
        <tr>
          <td><span class="type-badge type-badge-${meta.cssSuffix}"><i class="series-dot dot-${meta.cssSuffix}"></i>${escapeHtml(meta.label)}</span></td>
          <td title="${escapeHtml(new Date(row.recordedAt * 1000).toISOString())}">${escapeHtml(formatDateTime(row.recordedAt))}</td>
          <td>${escapeHtml(formatMeasurement(row))}</td>
          <td>${escapeHtml(row.source || "-")}</td>
          ${noteCell}
          ${adminCell}
        </tr>
      `;
    })
    .join("");

  elements.tableToggleButton.textContent = state.tableExpanded ? "⌃" : "⌄";
  elements.tableToggleButton.setAttribute("aria-label", state.tableExpanded ? t("collapse") : t("expand"));
  elements.tableToggleButton.title = state.tableExpanded ? t("collapse") : t("expand");
  elements.tablePagination.hidden = !state.tableExpanded || total <= 100;
  if (state.tableExpanded) {
    const pageCount = Math.max(1, Math.ceil(total / 100));
    elements.tablePageLabel.textContent = `Page ${state.tablePage + 1} of ${pageCount}`;
    elements.tablePreviousButton.disabled = state.tablePage === 0 || state.tableLoading;
    elements.tableNextButton.disabled = state.tablePage >= pageCount - 1 || state.tableLoading;
  }
}

function renderLoadError(message) {
  elements.chart.innerHTML = "";
  elements.chartEmpty.hidden = false;
  elements.chartEmpty.textContent = message;
  elements.tableBody.innerHTML =
    `<tr class="empty-row"><td colspan="${state.adminAuthenticated ? 6 : 5}">${escapeHtml(message)}</td></tr>`;
}

async function updateManualUsageEstimate() {
  const usageType = elements.addUsageType.value;
  const localRecordedAt = elements.fieldRecordedAt.value;
  const recordedAt = new Date(localRecordedAt);
  if (!USAGE_TYPES.includes(usageType) || Number.isNaN(recordedAt.getTime())) {
    clearManualUsageEstimate();
    return;
  }

  const requestId = ++manualEstimateRequestId;
  const editVersion = manualEstimateEditVersion;
  const params = new URLSearchParams({
    usageType,
    recordedAt: recordedAt.toISOString()
  });

  try {
    const response = await fetch(`/api/usage/interpolation?${params}`, {
      credentials: "same-origin",
      headers: { Accept: "application/json" },
      cache: "no-store"
    });
    const result = await response.json();
    if (
      requestId !== manualEstimateRequestId ||
      editVersion !== manualEstimateEditVersion ||
      !elements.addDialog.open
    ) return;
    if (response.status === 401) {
      await handleAdminSessionExpired();
      return;
    }
    if (!response.ok) return;

    if (result.estimatedPercent === null || !Number.isFinite(Number(result.estimatedPercent))) {
      clearManualUsageEstimate();
      return;
    }

    const value = String(Number(result.estimatedPercent));
    elements.addUsedPercent.value = value;
    lastAutoEstimatedValue = value;
  } catch {
    // 자동 추정 실패는 수동 입력을 막지 않는다.
  }
}

function clearManualUsageEstimate() {
  if (lastAutoEstimatedValue !== null && elements.addUsedPercent.value === lastAutoEstimatedValue) {
    elements.addUsedPercent.value = "0";
  }
  lastAutoEstimatedValue = null;
}

async function submitManualUsage(event) {
  event.preventDefault();
  if (!requireAdminSession()) {
    elements.addDialog.close();
    return;
  }

  const formData = new FormData(elements.addForm);
  const payload = {
    usageType: String(formData.get("usageType")),
    recordedAt: new Date(String(formData.get("recordedAt"))).toISOString(),
    usedPercent: numberFromForm(formData.get("usedPercent")),
    source: String(formData.get("source") || "manual"),
    note: String(formData.get("note") || "")
  };

  elements.addSubmitButton.disabled = true;
  try {
    const response = await fetch("/api/usage/manual", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    const result = await response.json();
    if (response.status === 401) {
      await handleAdminSessionExpired();
      return;
    }
    if (!response.ok) throw new Error(result.message || "저장에 실패했습니다.");

    elements.addDialog.close();
    elements.addForm.reset();
    lastAutoEstimatedValue = null;
    showToast(`${SERIES_META[payload.usageType].label} 사용량을 추가했습니다.`);
    await loadUsage();
  } catch (error) {
    showToast(error.message, true);
  } finally {
    elements.addSubmitButton.disabled = false;
  }
}

async function saveEntryNote(id, input, button) {
  if (!requireAdminSession()) return;

  const note = input.value.trim();
  input.disabled = true;
  button.disabled = true;
  try {
    const response = await fetch(`/api/usage/${id}`, {
      method: "PATCH",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ note })
    });
    const result = await response.json();
    if (response.status === 401) {
      await handleAdminSessionExpired();
      return;
    }
    if (!response.ok) throw new Error(result.message || t("noteSaveFailed"));

    const savedNote = result.note || "";
    input.value = savedNote;
    input.dataset.originalNote = savedNote;
    updateCachedNote(id, result.note, result.updatedAt);
    renderChart();
    showToast(t("noteSaved"));
  } catch (error) {
    showToast(error.message, true);
  } finally {
    input.disabled = false;
    button.disabled = input.value.trim() === input.dataset.originalNote;
  }
}

function updateCachedNote(id, note, updatedAt) {
  const collections = [
    state.tableEntries,
    state.data?.entries,
    state.data?.series?.["5h"],
    state.data?.series?.week,
    state.data?.series?.credit,
    Object.values(state.data?.baselines || {})
  ];
  for (const rows of collections) {
    for (const row of rows || []) {
      if (Number(row?.id) !== id) continue;
      row.note = note;
      row.updatedAt = updatedAt;
    }
  }
}

async function deleteEntry(id, usageType, recordedAt) {
  if (!requireAdminSession()) return;

  const label = SERIES_META[usageType]?.label || usageType;
  const time = recordedAt ? formatFullDateTime(Number(recordedAt)) : "";
  if (!window.confirm(`${label} 데이터(ID ${id}, ${time})를 삭제하시겠습니까?`)) return;

  try {
    const response = await fetch(`/api/usage/${id}`, {
      method: "DELETE",
      credentials: "same-origin"
    });
    const result = await response.json();
    if (response.status === 401) {
      await handleAdminSessionExpired();
      return;
    }
    if (!response.ok) throw new Error(result.message || "삭제에 실패했습니다.");

    showToast(`${label} 데이터를 삭제했습니다.`);
    await loadUsage();
  } catch (error) {
    showToast(error.message, true);
  }
}

function updateScaleButtons() {
  elements.scaleSelector.querySelectorAll("[data-scale]").forEach((button) => {
    const active = button.dataset.scale === state.scale;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
  });
  updateAppliedRangeLabel();
}

function updateAppliedRangeLabel() {
  if (!elements.chartAppliedRange) return;
  elements.chartAppliedRange.textContent = SCALES[state.scale]?.label || state.scale;
  elements.chartAppliedRange.setAttribute("aria-label", `${t("range")}: ${elements.chartAppliedRange.textContent}`);
}

function updateLegendButtons() {
  elements.seriesLegend.querySelectorAll("[data-series-toggle]").forEach((button) => {
    const usageType = button.dataset.seriesToggle;
    const available = usageType !== "5h" || hasUsageDataInRange(state.data, usageType);
    const active = available && state.visibleTypes.has(usageType);
    button.hidden = !available;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
  });
  const fiveHourAvailable = hasUsageDataInRange(state.data, "5h");
  elements.fiveHourLatest.hidden = !fiveHourAvailable;
}

function updateChartModeToggle() {
  if (!elements.chartModeToggle) return;
  const smooth = state.smoothChart;
  elements.chartModeToggle.classList.toggle("active", smooth);
  elements.chartModeToggle.setAttribute("aria-pressed", String(smooth));
  elements.chartModeToggle.setAttribute("aria-label", t(smooth ? "useStepChart" : "useSmoothChart"));
  elements.chartModeToggle.querySelector(".chart-mode-icon-step").hidden = smooth;
  elements.chartModeToggle.querySelector(".chart-mode-icon-smooth").hidden = !smooth;
  elements.chart.setAttribute("aria-label", t(smooth ? "chartAriaSmooth" : "chartAria"));
}

function updateResetForecastToggle() {
  if (!elements.resetForecastToggle) return;
  elements.resetForecastToggle.classList.toggle("active", state.resetForecast);
  elements.resetForecastToggle.setAttribute("aria-pressed", String(state.resetForecast));
  elements.resetForecastToggle.setAttribute(
    "aria-label",
    t(state.resetForecast ? "resetForecastOn" : "resetForecast")
  );
  elements.resetForecastStepper.hidden = !state.resetForecast;
  elements.resetForecastDays.textContent = String(state.resetForecastDays);
  elements.resetForecastDays.setAttribute("aria-label", `${t("resetForecastDays")}: ${state.resetForecastDays}`);
  elements.resetForecastDecrease.setAttribute("aria-label", t("decreaseForecastDays"));
  elements.resetForecastIncrease.setAttribute("aria-label", t("increaseForecastDays"));
  elements.resetForecastDecrease.disabled = state.resetForecastDays <= RESET_FORECAST_MIN_DAYS;
  elements.resetForecastIncrease.disabled = state.resetForecastDays >= RESET_FORECAST_MAX_DAYS;
}

function adjustResetForecastDays(delta) {
  const nextDays = clamp(
    state.resetForecastDays + delta,
    RESET_FORECAST_MIN_DAYS,
    RESET_FORECAST_MAX_DAYS
  );
  if (nextDays === state.resetForecastDays) return;
  state.resetForecastDays = nextDays;
  localStorage.setItem(RESET_FORECAST_DAYS_STORAGE_KEY, String(nextDays));
  updateResetForecastToggle();
  renderChart();
}

function setControlsDisabled(disabled) {
  elements.previousButton.disabled = disabled;
  elements.nextButton.disabled = disabled || state.page === 0;
  elements.refreshButton.disabled = disabled;
}

function setConnectionStatus(ok, text) {
  elements.connectionStatus.textContent = ok ? t("connected") : t("connectionError");
  elements.connectionStatus.className = `status-pill ${ok ? "status-ok" : "status-error"}`;
}

function syncUrl() {
  const query = new URLSearchParams(location.search);
  query.set("scale", state.scale);
  query.set("page", String(state.page));
  query.set("metric", state.metric);
  query.set("series", USAGE_TYPES.filter((type) => state.visibleTypes.has(type)).join(","));
  history.replaceState(null, "", `${location.pathname}?${query}${location.hash}`);
}

function showToast(message, error = false) {
  clearTimeout(toastTimer);
  elements.toast.textContent = message;
  elements.toast.classList.toggle("error", error);
  elements.toast.hidden = false;
  toastTimer = window.setTimeout(() => {
    elements.toast.hidden = true;
  }, 3600);
}

function formatMeasurement(row) {
  if (row.usageType === "credit") {
    return row.balance == null ? "-" : formatNumber(row.balance, 20);
  }
  const percent = utilizationPercent(row);
  return percent === null ? "-" : METRICS.percent.format(percent);
}

function utilizationPercent(row) {
  if (!row || row.usedPercent === null || row.usedPercent === undefined) return null;
  return row.usedPercent;
}

function formatDateTime(timestamp) {
  return new Intl.DateTimeFormat(LANGUAGE_LOCALES[currentLanguage], {
    month: currentLanguage === "en" ? "short" : "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: SCALES[state.scale].seconds <= 60 * 60 ? "2-digit" : undefined
  }).format(new Date(timestamp * 1000));
}

function formatFullDateTime(timestamp) {
  return new Intl.DateTimeFormat(LANGUAGE_LOCALES[currentLanguage], {
    year: "numeric",
    month: currentLanguage === "en" ? "short" : "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit"
  }).format(new Date(timestamp * 1000));
}

function formatChartTime(timestamp, rangeSeconds) {
  const options =
    rangeSeconds <= 24 * 60 * 60
      ? { hour: "2-digit", minute: "2-digit" }
      : { month: currentLanguage === "en" ? "short" : "2-digit", day: "2-digit", hour: "2-digit" };

  return new Intl.DateTimeFormat(LANGUAGE_LOCALES[currentLanguage], options).format(new Date(timestamp * 1000));
}

function formatNumber(value, maximumFractionDigits = 2) {
  if (!Number.isFinite(Number(value))) return "-";
  return new Intl.NumberFormat(LANGUAGE_LOCALES[currentLanguage], { maximumFractionDigits }).format(Number(value));
}

function formatCompact(value) {
  if (!Number.isFinite(Number(value))) return "-";
  return new Intl.NumberFormat(LANGUAGE_LOCALES[currentLanguage], {
    notation: Math.abs(Number(value)) >= 10_000 ? "compact" : "standard",
    maximumFractionDigits: 1
  }).format(Number(value));
}

function formatSigned(value, suffix = "", maximumFractionDigits = 2) {
  if (!Number.isFinite(Number(value))) return "-";
  const numeric = Number(value);
  return `${numeric > 0 ? "+" : ""}${formatNumber(numeric, maximumFractionDigits)}${suffix}`;
}

function formatNullable(value) {
  return value === null || value === undefined ? "-" : formatNumber(value);
}

function formatNullableCompact(value) {
  return value === null || value === undefined ? "-" : formatCompact(value);
}

function numberFromForm(value) {
  return Number(value);
}

function optionalNumberFromForm(value) {
  return value === "" || value === null ? null : Number(value);
}

function optionalIntegerFromForm(value) {
  return value === "" || value === null ? null : Number.parseInt(String(value), 10);
}

function toLocalDateTimeInput(date) {
  const shifted = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return shifted.toISOString().slice(0, 16);
}

function clamp(value, minimum, maximum) {
  return Math.min(maximum, Math.max(minimum, value));
}

function readResetForecastDays(enabled = true) {
  if (!enabled) return RESET_FORECAST_DEFAULT_DAYS;
  const stored = Number.parseInt(localStorage.getItem(RESET_FORECAST_DAYS_STORAGE_KEY) || "", 10);
  return Number.isFinite(stored)
    ? clamp(stored, RESET_FORECAST_MIN_DAYS, RESET_FORECAST_MAX_DAYS)
    : RESET_FORECAST_DEFAULT_DAYS;
}

function readCookie(name) {
  const prefix = `${encodeURIComponent(name)}=`;
  const entry = document.cookie.split(";").map((item) => item.trim()).find((item) => item.startsWith(prefix));
  return entry ? decodeURIComponent(entry.slice(prefix.length)) : null;
}

function writeCookie(name, value) {
  const secure = location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${encodeURIComponent(name)}=${encodeURIComponent(value)}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
