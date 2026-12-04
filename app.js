const INCOME_CATEGORIES = ["Lương","Thưởng","Làm thêm","Đầu tư","Kinh doanh","Khác"];
const EXPENSE_CATEGORIES = ["Ăn uống","Di chuyển","Nhà ở","Hóa đơn","Mua sắm","Giải trí","Sức khỏe","Giáo dục","Du lịch","Khác"];
const supabaseClient = window.moneyflowSupabase;
let currentUser = null;
let transactions = [];
let isLoadingTransactions = false;
let toastTimer;

const $ = (id) => document.getElementById(id);
const today = new Date();
const localDate = (d) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const currentMonth = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,"0")}`;
const money = (n) => new Intl.NumberFormat("vi-VN",{style:"currency",currency:"VND",maximumFractionDigits:0}).format(n || 0);
const dateText = (s) => { if(!s) return ""; const [y,m,d]=s.split("-"); return `${d}/${m}/${y}`; };
const escapeHTML = (s="") => String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function save(){ /* Giao dịch được lưu trực tiếp lên Supabase, không lưu LocalStorage. */ }
function normalizeTransaction(row){return {...row,amount:Number(row.amount),createdAt:row.created_at?new Date(row.created_at).getTime():Date.now()};}
async function loadTransactions(){
  if(!currentUser) return;
  isLoadingTransactions=true;
  const {data,error}=await supabaseClient.from("transactions").select("id,user_id,type,title,amount,date,category,note,created_at").order("date",{ascending:false}).order("created_at",{ascending:false});
  isLoadingTransactions=false;
  if(error){console.error(error);toast(`Không tải được giao dịch: ${error.message}`);return;}
  transactions=(data||[]).map(normalizeTransaction);
  renderAll();
}
function monthItems(month){return transactions.filter(t=>t.date.startsWith(month))}
function totals(items){return items.reduce((a,t)=>{a[t.type]+=Number(t.amount);return a},{income:0,expense:0})}
function toast(message){const el=$("toast");el.textContent=message;el.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove("show"),2600)}
function sortNewest(items){return [...items].sort((a,b)=>b.date.localeCompare(a.date)||b.createdAt-a.createdAt)}
function showView(view){
  document.querySelectorAll(".view").forEach(el=>el.classList.add("hidden"));
  $(`${view}View`).classList.remove("hidden");
  document.querySelectorAll(".nav-item").forEach(el=>el.classList.toggle("active",el.dataset.view===view));
  $("pageTitle").textContent=({dashboard:"Tổng quan",transactions:"Giao dịch",reports:"Báo cáo"})[view];
  if(view==="dashboard")renderDashboard();if(view==="transactions")renderTransactions();if(view==="reports")renderReport();
}
function renderDashboard(){
  const month=$("dashboardMonth").value||currentMonth, items=monthItems(month), t=totals(items);
  $("balanceValue").textContent=money(t.income-t.expense);$("incomeValue").textContent=money(t.income);$("expenseValue").textContent=money(t.expense);
  renderChart(items,month);renderCategories(items);renderRecent(items);
}
function renderChart(items,month){
  const days=Number(month.split("-")[1] && new Date(Number(month.slice(0,4)),Number(month.slice(5,7)),0).getDate());
  const daily=Array.from({length:days},()=>({income:0,expense:0}));
  items.forEach(t=>{const day=Number(t.date.slice(8,10))-1;if(daily[day])daily[day][t.type]+=Number(t.amount)});
  const max=Math.max(1,...daily.flatMap(d=>[d.income,d.expense]));
  $("cashflowChart").innerHTML=daily.map((d,i)=>`<div class="bar-day"><div class="bars"><span class="bar income" title="Thu: ${money(d.income)}" style="height:${d.income?Math.max(3,d.income/max*100):0}%"></span><span class="bar expense" title="Chi: ${money(d.expense)}" style="height:${d.expense?Math.max(3,d.expense/max*100):0}%"></span></div><small>${i+1}</small></div>`).join("");
}
function renderCategories(items){
  const expenses=items.filter(t=>t.type==="expense"), sums={};expenses.forEach(t=>sums[t.category]=(sums[t.category]||0)+Number(t.amount));
  const entries=Object.entries(sums).sort((a,b)=>b[1]-a[1]), total=entries.reduce((s,e)=>s+e[1],0);
  $("categoryBreakdown").innerHTML=entries.length?entries.slice(0,7).map(([name,value])=>`<div><div class="category-item-head"><span>${escapeHTML(name)}</span><strong>${money(value)}</strong></div><div class="progress"><span style="width:${total?value/total*100:0}%"></span></div></div>`).join(""):'<div class="empty-state">Chưa có khoản chi trong tháng này</div>';
}
function transactionRow(t,withActions=false){
  return `<tr><td><div class="transaction-name">${escapeHTML(t.title)}</div>${t.note?`<div class="transaction-note">${escapeHTML(t.note)}</div>`:""}</td><td>${escapeHTML(t.category)}</td><td>${dateText(t.date)}</td><td><span class="type-pill ${t.type}">${t.type==="income"?"Thu nhập":"Chi tiêu"}</span></td><td class="align-right ${t.type==="income"?"money-income":"money-expense"}">${t.type==="income"?"+":"−"}${money(t.amount)}</td>${withActions?`<td><div class="row-actions"><button class="icon-btn" data-edit="${t.id}" title="Sửa">✎</button><button class="icon-btn" data-delete="${t.id}" title="Xóa">×</button></div></td>`:""}</tr>`;
}
function renderRecent(items){const rows=sortNewest(items).slice(0,5);$("recentRows").innerHTML=rows.length?rows.map(t=>transactionRow(t)).join(""):'<tr><td colspan="5"><div class="empty-state">Chưa có giao dịch. Hãy thêm khoản thu hoặc chi đầu tiên.</div></td></tr>'}
function renderTransactions(){
  const q=$("searchInput").value.trim().toLowerCase(),type=$("typeFilter").value,cat=$("categoryFilter").value,month=$("monthFilter").value;
  const rows=sortNewest(transactions).filter(t=>(!q||t.title.toLowerCase().includes(q)||t.note.toLowerCase().includes(q))&&(type==="all"||t.type===type)&&(cat==="all"||t.category===cat)&&(!month||t.date.startsWith(month)));
  $("transactionRows").innerHTML=rows.length?rows.map(t=>transactionRow(t,true)).join(""):'<tr><td colspan="6"><div class="empty-state">Không tìm thấy giao dịch phù hợp.</div></td></tr>';
  $("tableCount").textContent=`Hiển thị ${rows.length} / ${transactions.length} giao dịch`;
}
function renderReport(){
  const items=monthItems($("reportMonth").value||currentMonth),t=totals(items),net=t.income-t.expense;
  $("reportNet").textContent=money(net);$("reportIncome").textContent=money(t.income);$("reportExpense").textContent=money(t.expense);
  const map={};items.forEach(x=>{const k=`${x.type}|${x.category}`;if(!map[k])map[k]={type:x.type,category:x.category,count:0,total:0};map[k].count++;map[k].total+=Number(x.amount)});
  const rows=Object.values(map).sort((a,b)=>b.total-a.total);
  $("reportRows").innerHTML=rows.length?rows.map(r=>`<tr><td>${escapeHTML(r.category)} <span class="type-pill ${r.type}">${r.type==="income"?"Thu":"Chi"}</span></td><td>${r.count}</td><td class="align-right">${money(r.total)}</td><td class="align-right">${r.type==="expense"&&t.expense?(r.total/t.expense*100).toFixed(1)+"%":"—"}</td></tr>`).join(""):'<tr><td colspan="4"><div class="empty-state">Chưa có dữ liệu trong tháng này.</div></td></tr>';
}
function updateCategories(type,selected){
  const list=type==="income"?INCOME_CATEGORIES:EXPENSE_CATEGORIES;
  $("categoryInput").innerHTML=list.map(c=>`<option ${c===selected?"selected":""}>${c}</option>`).join("");
}
function openModal(transaction=null){
  $("transactionForm").reset();$("transactionId").value=transaction?.id||"";
  $("modalTitle").textContent=transaction?"Chỉnh sửa giao dịch":"Thêm giao dịch";
  const type=transaction?.type||"income";document.querySelector(`input[name="type"][value="${type}"]`).checked=true;
  updateCategories(type,transaction?.category);$("titleInput").value=transaction?.title||"";
  $("amountInput").value=transaction?.amount||"";$("dateInput").value=transaction?.date||localDate(today);
  $("noteInput").value=transaction?.note||"";$("modalBackdrop").classList.remove("hidden");$("titleInput").focus();
}
function closeModal(){$("modalBackdrop").classList.add("hidden")}
async function saveTransaction(e){
  e.preventDefault();
  if(!currentUser){toast("Bạn cần đăng nhập trước.");return;}
  const id=$("transactionId").value,type=document.querySelector('input[name="type"]:checked').value;
  const item={type,title:$("titleInput").value.trim(),amount:Number($("amountInput").value),date:$("dateInput").value,category:$("categoryInput").value,note:$("noteInput").value.trim()};
  if(!item.title||!item.date||!Number.isFinite(item.amount)||item.amount<=0){toast("Vui lòng kiểm tra thông tin giao dịch.");return;}
  const submit=$("transactionForm").querySelector('button[type="submit"]');submit.disabled=true;submit.textContent="Đang lưu...";
  try{
    let result;
    if(id){
      result=await supabaseClient.from("transactions").update(item).eq("id",id).select("id,user_id,type,title,amount,date,category,note,created_at").single();
    }else{
      result=await supabaseClient.from("transactions").insert({...item,user_id:currentUser.id}).select("id,user_id,type,title,amount,date,category,note,created_at").single();
    }
    if(result.error) throw result.error;
    const saved=normalizeTransaction(result.data);
    if(id) transactions=transactions.map(t=>t.id===id?saved:t); else transactions.push(saved);
    closeModal();renderAll();toast(id?"Đã cập nhật giao dịch.":"Đã thêm giao dịch lên đám mây.");
  }catch(error){console.error(error);toast(`Không thể lưu giao dịch: ${error.message||"Lỗi kết nối"}`);}
  finally{submit.disabled=false;submit.textContent="Lưu giao dịch";}
}
function renderAll(){renderDashboard();renderTransactions();renderReport();populateCategoryFilter()}
function populateCategoryFilter(){const current=$("categoryFilter").value;const cats=[...new Set(transactions.map(t=>t.category))].sort();$("categoryFilter").innerHTML='<option value="all">Tất cả danh mục</option>'+cats.map(c=>`<option>${escapeHTML(c)}</option>`).join("");$("categoryFilter").value=cats.includes(current)?current:"all"}
function exportExcel(month=null){
  if(typeof XLSX==="undefined"){toast("Không tải được thư viện Excel. Hãy kiểm tra kết nối Internet.");return}
  const items=month?monthItems(month):sortNewest(transactions);
  const rows=items.map(t=>({"Ngày":dateText(t.date),"Loại":t.type==="income"?"Thu nhập":"Chi tiêu","Tên giao dịch":t.title,"Danh mục":t.category,"Số tiền (VNĐ)":Number(t.amount),"Ghi chú":t.note}));
  const totalsRow=totals(items);
  const summary=[{"Chỉ tiêu":"Tổng thu nhập","Số tiền (VNĐ)":totalsRow.income},{"Chỉ tiêu":"Tổng chi tiêu","Số tiền (VNĐ)":totalsRow.expense},{"Chỉ tiêu":"Chênh lệch thu - chi","Số tiền (VNĐ)":totalsRow.income-totalsRow.expense}];
  const wb=XLSX.utils.book_new();const ws=XLSX.utils.json_to_sheet(rows.length?rows:[{"Thông báo":"Chưa có giao dịch"}]);
  ws["!cols"]=[{wch:14},{wch:14},{wch:28},{wch:18},{wch:20},{wch:35}];XLSX.utils.book_append_sheet(wb,ws,"Giao dịch");
  const sumSheet=XLSX.utils.json_to_sheet(summary);sumSheet["!cols"]=[{wch:28},{wch:22}];XLSX.utils.book_append_sheet(wb,sumSheet,"Tổng kết");
  const filename=`MoneyFlow_${month||"tat-ca"}_${localDate(today)}.xlsx`;XLSX.writeFile(wb,filename);toast("Đã tạo file Excel.");
}
document.querySelectorAll(".nav-item").forEach(b=>b.addEventListener("click",()=>showView(b.dataset.view)));
document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>showView(b.dataset.go)));
$("openAdd").onclick=$("openAdd2").onclick=()=>openModal();
$("closeModal").onclick=$("cancelModal").onclick=closeModal;
$("modalBackdrop").addEventListener("click",e=>{if(e.target===$("modalBackdrop"))closeModal()});
$("transactionForm").addEventListener("submit",saveTransaction);
document.querySelectorAll('input[name="type"]').forEach(r=>r.addEventListener("change",()=>updateCategories(r.value)));
["searchInput","typeFilter","categoryFilter","monthFilter"].forEach(id=>$(id).addEventListener(id==="searchInput"?"input":"change",renderTransactions));
$("clearFilters").onclick=()=>{$("searchInput").value="";$("typeFilter").value="all";$("categoryFilter").value="all";$("monthFilter").value="";renderTransactions()};
$("transactionRows").addEventListener("click",e=>{
  const edit=e.target.closest("[data-edit]"),del=e.target.closest("[data-delete]");
  if(edit){const t=transactions.find(x=>x.id===edit.dataset.edit);if(t)openModal(t)}
  if(del){const t=transactions.find(x=>x.id===del.dataset.delete);if(t&&confirm(`Bạn có chắc muốn xóa giao dịch "${t.title}"?`)){(async()=>{const {error}=await supabaseClient.from("transactions").delete().eq("id",t.id);if(error){toast(`Không thể xóa: ${error.message}`);return;}transactions=transactions.filter(x=>x.id!==t.id);renderAll();toast("Đã xóa giao dịch.");})();}}
});
$("dashboardMonth").onchange=renderDashboard;$("reportMonth").onchange=renderReport;
$("exportExcel").onclick=()=>exportExcel();$("exportReport").onclick=()=>exportExcel($("reportMonth").value||currentMonth);
$("todayLabel").textContent=new Intl.DateTimeFormat("vi-VN",{weekday:"long",day:"2-digit",month:"2-digit",year:"numeric"}).format(today);
$("dashboardMonth").value=$("reportMonth").value=currentMonth;updateCategories("income");populateCategoryFilter();

let authMode = "login";
function setAuthMode(mode){
  authMode=mode;
  const registering=mode==="register";
  $("authTitle").textContent=registering?"Tạo tài khoản mới":"Chào mừng trở lại";
  $("authSubtitle").textContent=registering?"Đăng ký bằng email để đồng bộ tài chính trên mọi thiết bị.":"Đăng nhập để tiếp tục quản lý thu chi.";
  $("authSubmit").textContent=registering?"Tạo tài khoản":"Đăng nhập";
  $("confirmPasswordGroup").classList.toggle("hidden",!registering);
  $("authConfirmPassword").required=registering;
  $("authPassword").autocomplete=registering?"new-password":"current-password";
  $("authSwitchText").innerHTML=registering?'Đã có tài khoản? <button type="button" id="switchAuth">Đăng nhập</button>':'Chưa có tài khoản? <button type="button" id="switchAuth">Tạo tài khoản</button>';
  $("authError").textContent="";
  $("switchAuth").onclick=()=>setAuthMode(registering?"login":"register");
}
function showAuthError(message){$("authError").textContent=message;}
function showAuthScreen(){currentUser=null;transactions=[];$("appShell").classList.add("hidden");$("authScreen").classList.remove("hidden");$("signedInEmail").textContent="";}
async function enterApp(user){
  if(currentUser?.id===user.id && !$("appShell").classList.contains("hidden")) return;
  currentUser=user;
  $("authScreen").classList.add("hidden");$("appShell").classList.remove("hidden");
  $("signedInEmail").textContent=user.email||"";
  transactions=[];renderAll();
  await loadTransactions();
  showView("dashboard");
  await migrateLegacyTransactionsIfPresent();
}
async function migrateLegacyTransactionsIfPresent(){
  // Hỗ trợ nhập dữ liệu từ phiên bản MoneyFlow cũ trên đúng trình duyệt đã dùng trước đây.
  const oldUsername=sessionStorage.getItem("moneyflow_session_user_v1");
  if(!oldUsername) return;
  const legacyKey=`moneyflow_transactions_${oldUsername.toLowerCase()}`;
  const marker=`moneyflow_legacy_imported_${currentUser.id}_${oldUsername.toLowerCase()}`;
  if(localStorage.getItem(marker)) return;
  let oldRows=[];try{oldRows=JSON.parse(localStorage.getItem(legacyKey))||[]}catch{}
  if(!oldRows.length) return;
  if(!confirm(`Tìm thấy ${oldRows.length} giao dịch ở phiên bản cũ trên thiết bị này. Bạn có muốn nhập chúng vào tài khoản trực tuyến hiện tại không?`)) return;
  const payload=oldRows.map(t=>({user_id:currentUser.id,type:t.type,title:t.title,amount:Number(t.amount),date:t.date,category:t.category,note:t.note||""}));
  const {error}=await supabaseClient.from("transactions").insert(payload);
  if(error){toast(`Không nhập được dữ liệu cũ: ${error.message}`);return;}
  localStorage.setItem(marker,"1");
  await loadTransactions();toast("Đã nhập dữ liệu từ phiên bản cũ.");
}
$("authForm").addEventListener("submit",async e=>{
  e.preventDefault();
  const email=$("authEmail").value.trim().toLowerCase();
  const password=$("authPassword").value;
  showAuthError("");
  if(!supabaseClient){showAuthError("Chưa cấu hình Supabase. Hãy điền Project URL và anon/publishable key trong supabase-config.js.");return;}
  if(!email||!email.includes("@")){showAuthError("Vui lòng nhập địa chỉ email hợp lệ.");return;}
  if(password.length<6){showAuthError("Mật khẩu phải có ít nhất 6 ký tự.");return;}
  if(authMode==="register"&&password!==$("authConfirmPassword").value){showAuthError("Mật khẩu xác nhận không khớp.");return;}
  const submit=$("authSubmit");submit.disabled=true;submit.textContent="Đang xử lý...";
  try{
    if(authMode==="register"){
      const {data,error}=await supabaseClient.auth.signUp({email,password,options:{emailRedirectTo:window.location.href.split("#")[0]}});
      if(error) throw error;
      if(data.session){await enterApp(data.session.user);toast("Đăng ký thành công.");}
      else{showAuthError("Đã tạo tài khoản. Hãy kiểm tra email và nhấn liên kết xác nhận, sau đó quay lại đăng nhập.");toast("Vui lòng xác nhận email.");}
    }else{
      const {data,error}=await supabaseClient.auth.signInWithPassword({email,password});
      if(error) throw error;
      await enterApp(data.user);toast("Đăng nhập thành công.");
    }
  }catch(error){console.error(error);showAuthError(error.message||"Không thể xác thực. Vui lòng thử lại.");}
  finally{submit.disabled=false;submit.textContent=authMode==="register"?"Tạo tài khoản":"Đăng nhập";}
});
$("togglePassword").onclick=()=>{
  const input=$("authPassword"),show=input.type==="password";
  input.type=show?"text":"password";$("togglePassword").textContent=show?"Ẩn":"Hiện";
};
$("logoutButton").onclick=async()=>{
  const {error}=await supabaseClient.auth.signOut();
  if(error){toast(`Không thể đăng xuất: ${error.message}`);return;}
  showAuthScreen();$("authForm").reset();setAuthMode("login");toast("Đã đăng xuất.");
};
setAuthMode("login");
if(!supabaseClient){showAuthError("Chưa cấu hình Supabase. Hãy hoàn tất supabase-config.js theo README.");}
else{
  supabaseClient.auth.onAuthStateChange((event,session)=>{
    if(event==="SIGNED_OUT"||!session){showAuthScreen();return;}
    if(event==="SIGNED_IN"||event==="INITIAL_SESSION"||event==="TOKEN_REFRESHED"){
      if(session.user&&(!currentUser||currentUser.id!==session.user.id)){
        // Tránh gọi Supabase bất đồng bộ ngay bên trong callback auth.
        setTimeout(()=>enterApp(session.user),0);
      }
    }
  });
  supabaseClient.auth.getSession().then(({data,error})=>{
    if(error){showAuthError(error.message);return;}
    if(data.session) enterApp(data.session.user); else showAuthScreen();
  });
}
