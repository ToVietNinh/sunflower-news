docker exec -it mysql-container mysql -u root -p

Bắt đầu query ngay
  
  • Xem hướng dẫn chi tiết (DBeaver/TablePlus, SSH Tunnel, tạo user read-only, 10 bảng & SQL mẫu): docs/DB_ACCESS.md
  • Mở SSH Tunnel cho DBeaver / TablePlus (kết nối vào 127.0.0.1:13307):
    make prod-db-tunnel VPS_HOST=<VPS_HOST> VPS_USER=<VPS_USER>
  
  • Mở MySQL CLI trực tiếp qua SSH:
    make prod-db-cli VPS_HOST=<VPS_HOST> VPS_USER=<VPS_USER>
  
  • Backup DB về máy local trước khi chỉnh sửa:
    make prod-db-backup VPS_HOST=<VPS_HOST> VPS_USER=<VPS_USER>


trigger CI/CD