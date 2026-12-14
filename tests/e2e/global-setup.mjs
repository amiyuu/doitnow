import { execFileSync } from "node:child_process";
// 確認用ページ（/beta/）のテストが今の版で動くよう、テストの前にコピーする
export default function () { execFileSync("bash", ["scripts/deploy-beta.sh"], { stdio: "ignore" }); }
