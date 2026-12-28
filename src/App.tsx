import { useEffect } from "react";
import { useReset } from "./cloud/client";
import { L } from "./i18n";
import { put, useApp, type Tab } from "./state";
import { Account } from "./ui/Account";
import { AiDialog } from "./ui/AiDialog";
import { Check } from "./ui/Check";
import { Journal } from "./ui/Journal";
import { Photo } from "./ui/Photo";
import { Practice } from "./ui/Practice";
import { Reading } from "./ui/Reading";
import { Welcome } from "./ui/Welcome";
import { Eye, Icon } from "./ui/kit";

export function App() {
  const { en, seen, tab, open, entries, msg, ai, account } = useApp(), reset = useReset(), entry = entries.find((e) => e.id === open);
  useEffect(() => { document.documentElement.lang = en ? "en" : "ar"; document.documentElement.dir = en ? "ltr" : "rtl"; }, [en]);
  useEffect(() => { window.scrollTo(0, 0); }, [tab, open]);
  const tabs: [Tab, string, string][] = [["check", L("الرئيسية", "Home"), "house"], ["photo", L("صورة", "Photo"), "camera"], ["practice", L("تدرّب", "Practise"), "target"], ["journal", L("سجلّك", "Record"), "chart-bar"]];
  if (!seen) return <div className="app"><Welcome /></div>;
  return (
    <div className="app">
      <header className="top">
        <a className="brand" href="./"><Eye size={34} /><b>{L("بصيرة", "Baseera")}</b></a>
        <nav aria-label={L("الأقسام", "Sections")}>{tabs.map(([id, name, icon]) => <button key={id} aria-current={tab === id ? "page" : undefined} onClick={() => put({ tab: id, open: null })}><Icon n={icon} fill={tab === id} /><span>{name}</span></button>)}</nav>
        <button className="plain" lang={en ? "ar" : "en"} onClick={() => put({ en: !en, msg: null })}>{en ? "العربية" : "English"}</button>
      </header>
      {tab === "check" ? (entry ? <Reading key={entry.id} entry={entry} /> : <Check />) : tab === "photo" ? <Photo /> : tab === "practice" ? <Practice /> : <Journal />}
      {ai && <AiDialog />}{(account || reset) && <Account onClose={() => put({ account: false })} />}
      {msg && <div className="toast" role="status"><span>{msg.text}</span>{msg.undo && <button onClick={msg.undo}>{L("تراجع", "Undo")}</button>}</div>}
    </div>
  );
}
