"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { CmsSettings } from "../../lib/cms";
import { defaultCmsSettings } from "../../lib/cms";

type Resource = "services" | "projects" | "articles" | "testimonials" | "faqs" | "contact_requests";
type Item = Record<string, unknown> & { id: string; title?: string; question?: string; quote?: string; name?: string; phone?: string; status?: string; created_at?: string; published?: boolean };
type Field = { key: string; label: string; kind?: "text" | "textarea" | "number" | "boolean" | "image" | "select" | "list"; options?: [string,string][]; required?: boolean; hint?: string };
const resourceInfo: Record<Resource, { label: string; singular: string; icon: string; fields: Field[] }> = {
  services: { label: "الخدمات", singular: "الخدمة", icon: "◈", fields: [
    { key:"title",label:"اسم الخدمة",required:true },{ key:"slug",label:"الرابط المختصر",required:true,hint:"إنجليزي صغير مثل painting" },{ key:"summary",label:"نبذة قصيرة",kind:"textarea" },{ key:"description",label:"تفاصيل الخدمة",kind:"textarea"},{key:"image_url",label:"صورة الخدمة",kind:"image"},{key:"benefits",label:"مميزات الخدمة",kind:"list",hint:"ميزة واحدة في كل سطر"},{key:"steps",label:"خطوات التنفيذ",kind:"list",hint:"خطوة واحدة في كل سطر"},{key:"sort_order",label:"الترتيب",kind:"number"},{key:"published",label:"منشورة على الموقع",kind:"boolean"},
  ]},
  projects: { label:"المشاريع",singular:"المشروع",icon:"▧",fields:[{key:"title",label:"اسم المشروع",required:true},{key:"category",label:"التصنيف",kind:"select",options:[["paint","دهانات"],["gypsum","جبس بورد"],["decor","ديكور"],["epoxy","إيبوكسي"],["other","أخرى"]]},{key:"description",label:"وصف المشروع",kind:"textarea"},{key:"image_url",label:"صورة المشروع",kind:"image"},{key:"featured",label:"مشروع مميز",kind:"boolean"},{key:"sort_order",label:"الترتيب",kind:"number"},{key:"published",label:"ظاهر في المعرض",kind:"boolean"}]},
  articles: { label:"المقالات",singular:"المقال",icon:"▤",fields:[{key:"title",label:"عنوان المقال",required:true},{key:"slug",label:"الرابط المختصر",required:true,hint:"بالإنجليزية وبدون مسافات"},{key:"category",label:"التصنيف"},{key:"excerpt",label:"ملخص المقال",kind:"textarea"},{key:"content",label:"محتوى المقال",kind:"textarea"},{key:"image_url",label:"صورة المقال",kind:"image"},{key:"author",label:"الكاتب"},{key:"published_at",label:"تاريخ النشر",kind:"text",hint:"ISO مثل 2026-12-23T10:00:00Z"},{key:"published",label:"منشور",kind:"boolean"},{key:"sort_order",label:"الترتيب",kind:"number"}]},
  testimonials: { label:"آراء العملاء",singular:"رأي العميل",icon:"☆",fields:[{key:"quote",label:"نص الرأي",kind:"textarea",required:true},{key:"author",label:"اسم العميل",required:true},{key:"rating",label:"التقييم من 1 إلى 5",kind:"number"},{key:"sort_order",label:"الترتيب",kind:"number"},{key:"published",label:"ظاهر على الموقع",kind:"boolean"}]},
  faqs: { label:"الأسئلة الشائعة",singular:"السؤال",icon:"?",fields:[{key:"question",label:"السؤال",kind:"textarea",required:true},{key:"answer",label:"الإجابة",kind:"textarea",required:true},{key:"sort_order",label:"الترتيب",kind:"number"},{key:"published",label:"ظاهر على الموقع",kind:"boolean"}]},
  contact_requests: { label:"طلبات العملاء",singular:"الطلب",icon:"↗",fields:[] },
};
const sectionLabels: Record<string,string> = { hero:"الواجهة الرئيسية",colorStudio:"محاكي الألوان",services:"الخدمات",projects:"معرض الأعمال",why:"لماذا فخامة",testimonials:"آراء العملاء",articles:"المقالات",faq:"الأسئلة الشائعة",contact:"التواصل" };
const blankSettings = (): CmsSettings => structuredClone(defaultCmsSettings);
const initialForm = (resource: Resource): Record<string,unknown> => Object.fromEntries(resourceInfo[resource].fields.map((field) => [field.key, field.kind === "boolean" ? false : field.kind === "number" ? 0 : field.kind === "list" ? "" : field.key === "category" ? "paint" : ""]));
const itemTitle = (item: Item) => String(item.title ?? item.question ?? item.quote ?? item.name ?? "عنصر بدون عنوان");
const statusText: Record<string,string> = { new:"جديد",contacted:"تم التواصل",in_progress:"قيد المتابعة",closed:"مغلق" };

export function AdminDashboard({ email, signOutAction }: { email: string; signOutAction: () => Promise<void> }) {
  const router = useRouter();
  const [active, setActive] = useState<"overview"|"settings"|Resource>("overview");
  const [items, setItems] = useState<Item[]>([]);
  const [counts, setCounts] = useState<Record<string,number>>({});
  const [recent, setRecent] = useState<Item[]>([]);
  const [settings, setSettings] = useState<CmsSettings>(blankSettings);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Item|null>(null);
  const [form, setForm] = useState<Record<string,unknown>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const showNotice = useCallback((message: string) => { setNotice(message); window.setTimeout(() => setNotice(""), 4000); }, []);
  const loadSummary = useCallback(async () => {
    const response = await fetch("/api/admin/summary", { cache:"no-store" });
    const body = await response.json();
    if (response.ok) { setCounts(body.counts ?? {}); setRecent(body.recent ?? []); } else setError(body.error ?? "تعذر تحميل الملخص.");
  }, []);
  const loadSettings = useCallback(async () => {
    setLoading(true); setError("");
    try { const response=await fetch("/api/admin/settings",{cache:"no-store"}); const body=await response.json(); if(!response.ok) throw new Error(body.error); setSettings({...blankSettings(),...body.data}); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "تعذر تحميل الإعدادات."); }
    finally { setLoading(false); }
  }, []);
  const loadItems = useCallback(async (resource: Resource) => {
    setLoading(true); setError("");
    try { const response=await fetch(`/api/admin/${resource}`,{cache:"no-store"}); const body=await response.json(); if(!response.ok) throw new Error(body.error); setItems(body.data ?? []); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "تعذر تحميل البيانات."); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void loadSummary(); void loadSettings(); }, [loadSettings,loadSummary]);
  useEffect(() => { if (active !== "overview" && active !== "settings") void loadItems(active); }, [active,loadItems]);

  const openCreate = () => { if (active === "overview" || active === "settings") return; setEditing(null); setForm(initialForm(active)); setModalOpen(true); };
  const openEdit = (item: Item) => {
    if (active === "contact_requests" || active === "overview" || active === "settings") return;
    const values: Record<string,unknown> = {};
    for (const field of resourceInfo[active].fields) { const value=item[field.key]; values[field.key]=field.kind === "list" ? (Array.isArray(value) ? value.join("\n") : "") : field.key === "published_at" ? (value ? String(value) : "") : (value ?? (field.kind === "boolean" ? false : field.kind === "number" ? 0 : "")); }
    setEditing(item); setForm(values); setModalOpen(true);
  };
  const saveItem = async (event: FormEvent) => {
    event.preventDefault(); if(active === "overview" || active === "settings") return;
    setSaving(true); setError("");
    const payload: Record<string,unknown>={...form};
    for(const field of resourceInfo[active].fields) { if(field.kind === "list") payload[field.key]=String(payload[field.key]??"").split("\n").map((v)=>v.trim()).filter(Boolean); if(field.kind === "number") payload[field.key]=Number(payload[field.key]||0); if(field.key === "published_at" && !payload[field.key]) payload[field.key]=null; }
    try { const response=await fetch(`/api/admin/${active}`,{method:editing?"PATCH":"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(editing?{id:editing.id,data:payload}:payload)}); const body=await response.json(); if(!response.ok) throw new Error(body.error); setModalOpen(false); showNotice("تم حفظ التغييرات بنجاح."); await loadItems(active); await loadSummary(); }
    catch(cause){setError(cause instanceof Error?cause.message:"تعذر حفظ التغييرات.");} finally{setSaving(false);}
  };
  const deleteItem = async (item: Item) => {
    if(active === "overview" || active === "settings" || active === "contact_requests" || !window.confirm(`حذف «${itemTitle(item)}» نهائيًا؟`)) return;
    setError(""); try {const response=await fetch(`/api/admin/${active}?id=${encodeURIComponent(item.id)}`,{method:"DELETE"});const body=await response.json();if(!response.ok)throw new Error(body.error);showNotice("تم الحذف.");await loadItems(active);await loadSummary();}catch(cause){setError(cause instanceof Error?cause.message:"تعذر الحذف.");}
  };
  const changeLeadStatus = async (item: Item, status: string) => {
    try {const response=await fetch("/api/admin/contact_requests",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:item.id,status})});const body=await response.json();if(!response.ok)throw new Error(body.error);setItems((current)=>current.map((row)=>row.id===item.id?body.data:row));showNotice("تم تحديث حالة الطلب.");}catch(cause){setError(cause instanceof Error?cause.message:"تعذر تحديث الطلب.");}
  };
  const saveSettings = async (event: FormEvent) => {
    event.preventDefault(); setSaving(true); setError("");
    try {const response=await fetch("/api/admin/settings",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify(settings)});const body=await response.json();if(!response.ok)throw new Error(body.error);setSettings(body.data);showNotice("تم حفظ إعدادات الموقع.");router.refresh();}
    catch(cause){setError(cause instanceof Error?cause.message:"تعذر حفظ الإعدادات.");} finally{setSaving(false);}
  };
  const uploadImage = async (file?: File) => {
    if(!file)return; setUploading(true);setError("");
    try{const data=new FormData();data.set("file",file);const response=await fetch("/api/admin/upload",{method:"POST",body:data});const body=await response.json();if(!response.ok)throw new Error(body.error);setForm((current)=>({...current,image_url:body.url}));showNotice("تم رفع الصورة.");}
    catch(cause){setError(cause instanceof Error?cause.message:"تعذر رفع الصورة.");}finally{setUploading(false);}
  };

  const currentLabel = active === "overview" ? "نظرة عامة" : active === "settings" ? "إعدادات الموقع" : resourceInfo[active].label;

  return <main className="admin-shell" dir="rtl">
    <aside className="admin-sidebar">
      <a className="admin-side-brand" href="/"><span>ف</span><strong>فخامة<small>إدارة الموقع</small></strong></a>
      <p className="admin-side-caption">القائمة الرئيسية</p>
      <nav className="admin-side-nav" aria-label="لوحة الإدارة">
        <button className={active==="overview"?"active":""} onClick={()=>setActive("overview")}><span>⌂</span>نظرة عامة</button>
        <p className="admin-side-caption">إدارة المحتوى</p>
        {(["services","projects","articles","testimonials","faqs"] as Resource[]).map((resource)=><button key={resource} className={active===resource?"active":""} onClick={()=>setActive(resource)}><span>{resourceInfo[resource].icon}</span>{resourceInfo[resource].label}<small>{counts[resource]??0}</small></button>)}
        <button className={active==="contact_requests"?"active":""} onClick={()=>setActive("contact_requests")}><span>↗</span>طلبات العملاء<small>{counts.contact_requests??0}</small></button>
        <p className="admin-side-caption">الموقع</p>
        <button className={active==="settings"?"active":""} onClick={()=>{setActive("settings");void loadSettings();}}><span>⚙</span>الإعدادات والهوية</button>
      </nav>
      <a className="admin-view-site" href="/" target="_blank" rel="noreferrer">عرض الموقع <span>↗</span></a>
      <div className="admin-sidebar-user"><span>{email.slice(0,1).toUpperCase()}</span><div><strong>{email}</strong><small>مدير الموقع</small></div><form action={signOutAction}><button title="تسجيل الخروج" aria-label="تسجيل الخروج">⇥</button></form></div>
    </aside>

    <section className="admin-main">
      <header className="admin-topbar"><div><span className="admin-top-kicker">لوحة التحكم</span><h1>{currentLabel}</h1></div><div className="admin-top-actions"><span className="admin-live-indicator">الموقع متصل</span><a href="/" target="_blank" rel="noreferrer" className="admin-preview-link">معاينة الموقع ↗</a></div></header>
      <div className="admin-content">
        {error && <div className="admin-alert admin-alert-error" role="alert">{error}<button onClick={()=>setError("")} aria-label="إغلاق">×</button></div>}
        {notice && <div className="admin-alert admin-alert-success" role="status">{notice}</div>}
        {active === "overview" && <Overview counts={counts} loading={loading} recent={recent} onOpen={setActive} />}
        {active === "settings" && <SettingsPanel settings={settings} setSettings={setSettings} saving={saving} loading={loading} onSave={saveSettings} />}
        {active !== "overview" && active !== "settings" && <ResourcePanel resource={active} items={items} loading={loading} onCreate={openCreate} onEdit={openEdit} onDelete={deleteItem} onStatus={changeLeadStatus} />}
      </div>
    </section>

    {modalOpen && active !== "overview" && active !== "settings" && active !== "contact_requests" && <div className="admin-modal-backdrop" onMouseDown={(event)=>{if(event.target===event.currentTarget)setModalOpen(false);}}><form className="admin-edit-modal" onSubmit={saveItem}>
      <header><div><span className="admin-eyebrow">{editing?"تعديل المحتوى":"إضافة محتوى"}</span><h2>{editing?"تعديل":"إضافة"} {resourceInfo[active].singular}</h2></div><button type="button" className="admin-close" onClick={()=>setModalOpen(false)} aria-label="إغلاق">×</button></header>
      <div className="admin-form-grid">{resourceInfo[active].fields.map((field)=> <FormField key={field.key} field={field} value={form[field.key]} uploading={uploading} onChange={(value)=>setForm((current)=>({...current,[field.key]:value}))} onUpload={uploadImage} />)}</div>
      <footer><button type="button" className="admin-secondary-button" onClick={()=>setModalOpen(false)}>إلغاء</button><button className="admin-primary-button" type="submit" disabled={saving||uploading}>{saving?"جارٍ الحفظ…":"حفظ التغييرات"}</button></footer>
    </form></div>}
  </main>;
}

function Overview({ counts,loading,recent,onOpen }: {counts:Record<string,number>;loading:boolean;recent:Item[];onOpen:(tab:"settings"|Resource)=>void}) {
  const cards: [Resource,string,string][]=[["services","الخدمات","◈"],["projects","المشاريع","▧"],["articles","المقالات","▤"],["contact_requests","طلبات العملاء","↗"]];
  return <>
    <div className="admin-welcome"><div><span>مرحبًا بك في إدارة فخامة</span><h2>محتوى موقعك في مكان واحد.</h2><p>عدّل الخدمات والصور وبيانات الموقع، وتابع الطلبات الجديدة من العملاء.</p></div><div className="admin-welcome-art" aria-hidden="true">ف</div></div>
    <div className="admin-stat-grid">{cards.map(([key,label,icon])=><button className="admin-stat-card" key={key} onClick={()=>onOpen(key)}><span className="admin-stat-icon">{icon}</span><span className="admin-stat-label">{label}</span><strong>{loading?"—":counts[key]??0}</strong><small>إدارة {label} <b>←</b></small></button>)}</div>
    <div className="admin-overview-grid"><section className="admin-panel"><header className="admin-panel-heading"><div><span className="admin-eyebrow">آخر التحديثات</span><h2>طلبات العملاء الأخيرة</h2></div><button className="admin-link-button" onClick={()=>onOpen("contact_requests")}>عرض الكل ←</button></header>
      {loading?<div className="admin-empty-state">جارٍ تحميل البيانات…</div>:recent.length?<div className="admin-recent-list">{recent.map((item)=><div className="admin-recent-row" key={item.id}><span className="admin-lead-avatar">{String(item.name??"ع").slice(0,1)}</span><div className="admin-recent-main"><strong>{String(item.name??"")}</strong><span>{String(item.service??"")} · {String(item.phone??"")}</span></div><span className={`admin-status status-${String(item.status??"")}`}>{statusText[String(item.status??"")]||String(item.status??"")}</span></div>)}</div>:<div className="admin-empty-state"><span>↗</span><strong>لا توجد طلبات بعد</strong><p>ستظهر هنا طلبات نموذج التواصل.</p></div>}
    </section><section className="admin-panel admin-quick-panel"><span className="admin-eyebrow">إدارة سريعة</span><h2>ابدأ بتحديث موقعك</h2><p>ارفع صور مشاريعك الجديدة، أو حدّث رقم التواصل ليصل العملاء إليك بسهولة.</p><button className="admin-primary-button" onClick={()=>onOpen("settings")}>إعدادات الموقع <span>←</span></button><button className="admin-secondary-button" onClick={()=>onOpen("projects")}>إدارة معرض الأعمال</button></section></div>
  </>;
}

function ResourcePanel({resource,items,loading,onCreate,onEdit,onDelete,onStatus}: {resource:Resource;items:Item[];loading:boolean;onCreate:()=>void;onEdit:(item:Item)=>void;onDelete:(item:Item)=>void;onStatus:(item:Item,status:string)=>void}) {
  const isLeads=resource==="contact_requests";
  return <section className="admin-panel admin-resource-panel"><header className="admin-panel-heading"><div><span className="admin-eyebrow">{isLeads?"التواصل والاستفسارات":"إدارة وتحديث المحتوى"}</span><h2>{resourceInfo[resource].label}</h2><p>{isLeads?"راجع الطلبات وحدث حالتها بعد التواصل مع العميل.":"المحتوى المنشور يظهر على الموقع بعد الحفظ."}</p></div>{!isLeads&&<button className="admin-primary-button" onClick={onCreate}>＋ إضافة {resourceInfo[resource].singular}</button>}</header>
    {loading?<div className="admin-empty-state">جارٍ تحميل البيانات…</div>:items.length?<div className="admin-items-list">{items.map((item)=><article className="admin-content-row" key={item.id}>
      {typeof item.image_url==="string"&&item.image_url?<img className="admin-row-image" src={item.image_url} alt="" />:<span className="admin-row-placeholder">{resourceInfo[resource].icon}</span>}
      <div className="admin-row-copy"><div className="admin-row-title"><h3>{itemTitle(item)}</h3>{item.published!==undefined&&<span className={`admin-status ${item.published?"status-published":"status-draft"}`}>{item.published?"منشور":"مسودة"}</span>}</div><p>{String(item.summary??item.excerpt??item.answer??item.description??item.phone??"")}</p>{item.created_at&&<small>{new Date(item.created_at).toLocaleString("ar-SA")}</small>}</div>
      {isLeads?<div className="admin-row-lead-actions"><a href={`https://wa.me/${String(item.phone??"").replace(/\D/g,"")}`} target="_blank" rel="noreferrer" className="admin-secondary-button">واتساب العميل ↗</a><select value={item.status??"new"} onChange={(event)=>onStatus(item,event.target.value)} aria-label="حالة الطلب">{Object.entries(statusText).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></div>:<div className="admin-row-actions"><button onClick={()=>onEdit(item)}>تعديل</button><button className="danger" onClick={()=>onDelete(item)}>حذف</button></div>}
    </article>)}</div>:<div className="admin-empty-state"><span>{resourceInfo[resource].icon}</span><strong>لا يوجد محتوى بعد</strong><p>{isLeads?"عند وصول طلب من الموقع سيظهر هنا.":`ابدأ بإضافة ${resourceInfo[resource].singular} ليظهر على الموقع.`}</p>{!isLeads&&<button className="admin-secondary-button" onClick={onCreate}>＋ إضافة {resourceInfo[resource].singular}</button>}</div>}
  </section>;
}

function FormField({field,value,uploading,onChange,onUpload}: {field:Field;value:unknown;uploading:boolean;onChange:(value:unknown)=>void;onUpload:(file?:File)=>void}) {
  if(field.kind==="boolean")return <label className="admin-switch-field"><span><strong>{field.label}</strong>{field.hint&&<small>{field.hint}</small>}</span><input type="checkbox" checked={Boolean(value)} onChange={(event)=>onChange(event.target.checked)} /><i /></label>;
  if(field.kind==="select")return <label>{field.label}<select value={String(value??"")} onChange={(event)=>onChange(event.target.value)}>{field.options?.map(([option,label])=><option key={option} value={option}>{label}</option>)}</select>{field.hint&&<small>{field.hint}</small>}</label>;
  if(field.kind==="image")return <label className="admin-image-field">{field.label}<input value={String(value??"")} onChange={(event)=>onChange(event.target.value)} placeholder="رابط الصورة أو ارفع صورة" />{typeof value==="string"&&value&&<img src={value} alt="معاينة" /> }<span className="admin-upload-row"><input type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={(event)=>onUpload(event.target.files?.[0])} /><small>{uploading?"جارٍ الرفع…":"حتى 6 ميجابايت · JPG / PNG / WebP / AVIF"}</small></span></label>;
  if(field.kind==="textarea"||field.kind==="list")return <label className="admin-wide-field">{field.label}<textarea required={field.required} rows={field.kind==="list"?4:field.key==="content"?9:4} value={String(value??"")} onChange={(event)=>onChange(event.target.value)} placeholder={field.hint} />{field.hint&&<small>{field.hint}</small>}</label>;
  return <label>{field.label}<input required={field.required} type={field.kind==="number"?"number":"text"} value={String(value??"")} onChange={(event)=>onChange(field.kind==="number"?Number(event.target.value):event.target.value)} placeholder={field.hint} /></label>;
}

function SettingsPanel({settings,setSettings,saving,loading,onSave}: {settings:CmsSettings;setSettings:(value:CmsSettings)=>void;saving:boolean;loading:boolean;onSave:(event:FormEvent)=>void}) {
  const update=(key:keyof CmsSettings,value:unknown)=>setSettings({...settings,[key]:value});
  return <form className="admin-settings-form" onSubmit={onSave}>
    <section className="admin-panel"><header className="admin-panel-heading"><div><span className="admin-eyebrow">محتوى الصفحة الرئيسية</span><h2>الواجهة الرئيسية والعناوين</h2><p>العناوين والنصوص التي تظهر في الأقسام المختلفة.</p></div></header><div className="admin-settings-grid">
      <label>اسم الموقع<input value={settings.siteName} onChange={(e)=>update("siteName",e.target.value)} /></label><label>شارة الواجهة<input value={settings.heroBadge} onChange={(e)=>update("heroBadge",e.target.value)} /></label><label className="admin-wide-field">عنوان الواجهة<input value={settings.heroTitle} onChange={(e)=>update("heroTitle",e.target.value)} /></label><label className="admin-wide-field">النص التعريفي<textarea rows={3} value={settings.heroSubtitle} onChange={(e)=>update("heroSubtitle",e.target.value)} /></label><label>نص الزر الرئيسي<input value={settings.heroPrimaryCta} onChange={(e)=>update("heroPrimaryCta",e.target.value)} /></label><label>نص الزر الثاني<input value={settings.heroSecondaryCta} onChange={(e)=>update("heroSecondaryCta",e.target.value)} /></label>
      <label>عنوان محاكي الألوان<input value={settings.colorTitle} onChange={(e)=>update("colorTitle",e.target.value)} /></label><label>عنوان الخدمات<input value={settings.servicesTitle} onChange={(e)=>update("servicesTitle",e.target.value)} /></label><label className="admin-wide-field">وصف محاكي الألوان<textarea rows={2} value={settings.colorSubtitle} onChange={(e)=>update("colorSubtitle",e.target.value)} /></label><label className="admin-wide-field">وصف الخدمات<textarea rows={2} value={settings.servicesSubtitle} onChange={(e)=>update("servicesSubtitle",e.target.value)} /></label><label>عنوان معرض الأعمال<input value={settings.projectsTitle} onChange={(e)=>update("projectsTitle",e.target.value)} /></label><label>عنوان لماذا فخامة<input value={settings.whyTitle} onChange={(e)=>update("whyTitle",e.target.value)} /></label><label>عنوان آراء العملاء<input value={settings.testimonialsTitle} onChange={(e)=>update("testimonialsTitle",e.target.value)} /></label><label>عنوان المقالات<input value={settings.articlesTitle} onChange={(e)=>update("articlesTitle",e.target.value)} /></label><label>عنوان الأسئلة الشائعة<input value={settings.faqTitle} onChange={(e)=>update("faqTitle",e.target.value)} /></label><label>عنوان التواصل<input value={settings.contactTitle} onChange={(e)=>update("contactTitle",e.target.value)} /></label>
    </div></section>
    <section className="admin-panel"><header className="admin-panel-heading"><div><span className="admin-eyebrow">بيانات النشاط التجاري</span><h2>التواصل والعلامة التجارية</h2></div></header><div className="admin-settings-grid"><label>رقم الهاتف<input dir="ltr" value={settings.phone} onChange={(e)=>update("phone",e.target.value)} /></label><label>رقم واتساب الدولي بدون +<input dir="ltr" value={settings.whatsapp} onChange={(e)=>update("whatsapp",e.target.value)} /></label><label>البريد الإلكتروني<input type="email" value={settings.email} onChange={(e)=>update("email",e.target.value)} /></label><label>العنوان<input value={settings.address} onChange={(e)=>update("address",e.target.value)} /></label><label className="admin-wide-field">رابط إنستجرام<input dir="ltr" value={settings.instagram} onChange={(e)=>update("instagram",e.target.value)} placeholder="https://instagram.com/..." /></label></div></section>
    <section className="admin-panel"><header className="admin-panel-heading"><div><span className="admin-eyebrow">الألوان والإظهار</span><h2>الهوية البصرية والأقسام</h2><p>اختر الألوان، وحدد الأقسام الظاهرة على الصفحة الرئيسية.</p></div></header><div className="admin-settings-grid admin-color-grid">{(["emerald","cream","beige"] as const).map((key)=><label key={key} className="admin-color-control"><span>{key==="emerald"?"أخضر زمردي":key==="cream"?"أصفر كريمي":"رمادي بيج"}</span><input type="color" value={settings[key]} onChange={(e)=>update(key,e.target.value)} /><code>{settings[key]}</code></label>)}</div><div className="admin-section-toggles">{Object.entries(sectionLabels).map(([key,label])=><label key={key}><input type="checkbox" checked={settings.sections[key]!==false} onChange={(e)=>update("sections",{...settings.sections,[key]:e.target.checked})} /><span>{label}</span></label>)}</div></section>
    <section className="admin-panel"><header className="admin-panel-heading"><div><span className="admin-eyebrow">الظهور في البحث</span><h2>إعدادات SEO</h2></div></header><div className="admin-settings-grid"><label className="admin-wide-field">عنوان نتيجة البحث<input value={settings.seoTitle} onChange={(e)=>update("seoTitle",e.target.value)} /></label><label className="admin-wide-field">وصف نتيجة البحث<textarea rows={3} value={settings.seoDescription} onChange={(e)=>update("seoDescription",e.target.value)} /></label></div></section>
    <div className="admin-settings-save"><span>{loading?"جارٍ تحميل الإعدادات…":"حفظ الإعدادات ينشر التحديث مباشرة على الموقع."}</span><button className="admin-primary-button" disabled={saving||loading}>{saving?"جارٍ الحفظ…":"حفظ التغييرات"}</button></div>
  </form>;
}
