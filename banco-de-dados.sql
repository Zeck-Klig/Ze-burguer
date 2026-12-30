-- Zé Burger — banco de exemplo (importe no SEU MySQL)
-- Marca Zé Burger de Zeck Kliglinton Duarte. Ver MARCA.md no repositório.
SET NAMES utf8mb4;
CREATE TABLE IF NOT EXISTS users (id INT AUTO_INCREMENT PRIMARY KEY, username VARCHAR(60) UNIQUE NOT NULL, name VARCHAR(120) NOT NULL, pin_hash CHAR(64) NOT NULL, role VARCHAR(30) NOT NULL DEFAULT 'cliente', avatar JSON NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS sessions (token CHAR(64) PRIMARY KEY, user_id INT NOT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS ingredients (id INT AUTO_INCREMENT PRIMARY KEY, item_key VARCHAR(60) UNIQUE NOT NULL, name VARCHAR(120) NOT NULL, category VARCHAR(30) NOT NULL, price_cents INT NOT NULL DEFAULT 0, stock_qty INT NOT NULL DEFAULT 0, min_stock INT NOT NULL DEFAULT 10, active TINYINT NOT NULL DEFAULT 1);
CREATE TABLE IF NOT EXISTS orders (id INT AUTO_INCREMENT PRIMARY KEY, user_id INT NULL, customer_name VARCHAR(120) NOT NULL, status VARCHAR(30) NOT NULL DEFAULT 'recebido', total_cents INT NOT NULL DEFAULT 0, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS order_items (id INT AUTO_INCREMENT PRIMARY KEY, order_id INT NOT NULL, label VARCHAR(200) NOT NULL, station VARCHAR(20) NOT NULL, status VARCHAR(30) NOT NULL DEFAULT 'aguardando', price_cents INT NOT NULL DEFAULT 0, layers JSON NULL);
CREATE TABLE IF NOT EXISTS suppliers (id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(120) NOT NULL, contact VARCHAR(200) NULL, notes VARCHAR(300) NULL);
CREATE TABLE IF NOT EXISTS purchases (id INT AUTO_INCREMENT PRIMARY KEY, supplier_id INT NOT NULL, ingredient_id INT NOT NULL, qty INT NOT NULL, cost_cents INT NOT NULL DEFAULT 0, status VARCHAR(30) NOT NULL DEFAULT 'pedido', created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS transactions (id INT AUTO_INCREMENT PRIMARY KEY, kind VARCHAR(20) NOT NULL, label VARCHAR(200) NOT NULL, amount_cents INT NOT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS scores (id INT AUTO_INCREMENT PRIMARY KEY, user_id INT NULL, name VARCHAR(120) NOT NULL, points INT NOT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS settings (id INT PRIMARY KEY, data JSON NOT NULL);
INSERT INTO settings (id,data) VALUES (1,'{"about":"A Zé Burger nasceu em 1994 com uma ideia simples: lanche montado na hora, do teu jeito, sem miséria de recheio. Blend prensado na chapa, pão macio, queijo derretendo e aquele molho da casa que ninguém copia. Aqui quem manda no lanche é tu — o Zé só monta.","addresses":[{"name":"Matriz — Centro","address":"Rua das Palmeiras, 1994 — Centro","hours":"Seg a dom, das 11h às 23h"},{"name":"Unidade Esquina","address":"Av. Central, 750 — Jardim das Flores","hours":"Seg a sáb, das 11h às 22h"}],"phone":"(11) 4002-1994","whatsapp":"(11) 99999-1994","email":"contato@zeburger.com.br","instagram":"@zeburger"}') ON DUPLICATE KEY UPDATE id=id;
-- Contas de demonstração da equipe (PIN 1234). TROQUE os PINs ou apague estas contas antes de abrir ao público.
INSERT IGNORE INTO users (username,name,pin_hash,role) VALUES
('dono','Dono da casa',SHA2('1234',256),'dono'),
('cozinha','Equipe Cozinha',SHA2('1234',256),'cozinha'),
('bar','Equipe Bar',SHA2('1234',256),'bar'),
('financeiro','Financeiro',SHA2('1234',256),'financeiro'),
('compras','Compras e Fornecedor',SHA2('1234',256),'compras'),
('estoque','Estoque',SHA2('1234',256),'estoque'),
('demo','Cliente Demo',SHA2('1234',256),'cliente');
INSERT IGNORE INTO suppliers (name,contact,notes) VALUES
('Distribuidora Pão & Cia','contato@exemplo.com','Pães e secos'),
('Frigorífico Chapa Boa','contato@exemplo.com','Blends e bacon'),
('Hortifruti da Esquina','contato@exemplo.com','Saladas e tomate'),
('Bebidas Geladas SA','contato@exemplo.com','Refrigerantes e shakes');
INSERT IGNORE INTO ingredients (item_key,name,category,price_cents,stock_qty,min_stock) VALUES
('pao-brioche','Pão brioche','pao',600,60,15),('pao-gergelim','Pão com gergelim','pao',500,55,15),('pao-australiano','Pão australiano','pao',700,34,12),('pao-integral','Pão integral','pao',600,28,10),
('blend-smash','Smash 90g','blend',1200,80,20),('blend-classico','Blend da casa 160g','blend',1600,64,20),('blend-duplo','Duplo smash','blend',2000,40,15),('frango-crispy','Frango crispy','blend',1400,36,12),('blend-veggie','Blend veggie','blend',1400,22,10),
('queijo-cheddar','Cheddar','queijo',400,70,20),('queijo-mucarela','Muçarela','queijo',350,58,15),('queijo-prato','Queijo prato','queijo',350,44,15),('queijo-creme','Creme de queijo','queijo',500,30,10),
('alface','Alface crocante','acompanhamento',150,50,15),('tomate','Tomate','acompanhamento',150,46,15),('cebola-roxa','Cebola roxa','acompanhamento',100,40,12),('picles','Picles','acompanhamento',200,38,12),('bacon','Bacon crocante','acompanhamento',600,18,15),('ovo','Ovo na chapa','acompanhamento',300,42,12),('cebola-caramelizada','Cebola caramelizada','acompanhamento',300,26,10),('batata-palha','Batata palha','acompanhamento',200,48,12),('jalapeno','Jalapeño','acompanhamento',250,6,10),
('molho-casa','Maionese da casa','molho',200,65,15),('molho-ketchup','Ketchup','molho',100,70,15),('molho-mostarda','Mostarda','molho',100,52,12),('molho-barbecue','Barbecue defumado','molho',250,34,10),('molho-cheddar','Cheddar cremoso','molho',400,28,10),('molho-pimenta','Pimenta da casa','molho',150,24,8),
('refri-lata','Refrigerante lata','bebida',700,90,24),('refri-600','Refrigerante 600ml','bebida',1000,48,18),('suco-laranja','Suco de laranja','bebida',900,30,12),('agua','Água mineral','bebida',400,72,24),('cha-gelado','Chá gelado de limão','bebida',800,26,10),
('shake-ovomaltine','Milkshake de ovomaltine','shake',1600,24,8),('shake-morango','Milkshake de morango','shake',1500,20,8),('shake-chocolate','Milkshake de chocolate','shake',1500,22,8),('shake-baunilha','Milkshake de baunilha','shake',1400,18,8),
('batata-frita','Batata frita','porcao',1400,45,15),('batata-cheddar-bacon','Batata com cheddar e bacon','porcao',2200,25,10),('onion-rings','Onion rings','porcao',1600,28,10),('nuggets','Nuggets da casa','porcao',1500,32,10);
