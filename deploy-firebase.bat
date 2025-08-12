
@echo off
echo 正在部署 Firebase 规则和索引...

echo.
echo 1. 部署 Firestore 安全规则...
firebase deploy --only firestore:rules

echo.
echo 2. 部署 Firestore 索引...
firebase deploy --only firestore:indexes

echo.
echo 3. 部署 Storage 安全规则...
firebase deploy --only storage

echo.
echo Firebase 部署完成！
echo 请检查上面的输出确认是否成功。
pause