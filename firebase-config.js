// الصق هنا إعدادات مشروع Firebase (Project settings > Your apps > Web app)
window.FIREBASE_CONFIG = {
  apiKey: "AIzaSyChh6QcgePyhXlVeOVMXNwFBDCuC9EMuuc",
  authDomain: "maintenance-9a5ef-30502.firebaseapp.com",
  projectId: "maintenance-9a5ef-30502",
  storageBucket: "maintenance-9a5ef-30502.firebasestorage.app",
  messagingSenderId: "752487799188",
  appId: "1:752487799188:web:d2669a74129e0ad53f1781"
};
/* ====== قائمة إيميلات المديرين — المكان الوحيد اللي بتتحدد فيه ======
   أي إيميل في القائمة دي = مدير (يشوف كل المستخدمين وكل السجلات).
   أي إيميل تاني = مستخدم عادي (يشوف سجله هو بس). */
window.ADMIN_EMAILS = [
  "mohamedkhaledsalem3@gmail.com"
];
window.isAdminEmail = function(e){
  const x=String(e||'').trim().toLowerCase();
  return !!x && (window.ADMIN_EMAILS||[]).some(a=>String(a||'').trim().toLowerCase()===x);
};
window.ADMIN_EMAIL = (window.ADMIN_EMAILS[0]||'');
