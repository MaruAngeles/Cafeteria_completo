from contextlib import asynccontextmanager
from decimal import Decimal

from fastapi import Depends, FastAPI, HTTPException, Query, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from .database import Base, SessionLocal, engine, get_db
from .models import Expense, Order, OrderItem, Product, Role, Sale, SaleItem, User
from .schemas import ExpenseInput, LoginRequest, OrderInput, ProductInput, ProductUpdate, SaleInput, UserInput, UserUpdate
from .security import create_token, current_user, password_hash, require_roles

ROLES = ("admin", "cocina", "caja", "mesero")


def seed_database() -> None:
    with SessionLocal() as db:
        roles = {}
        for role_name in ROLES:
            role = db.scalar(select(Role).where(Role.name == role_name))
            if not role:
                role = Role(name=role_name)
                db.add(role)
                db.flush()
            roles[role_name] = role

        initial_users = (
            ("Administrador", "admin", "123", "admin"),
            ("Cocina", "cocina", "123", "cocina"),
            ("Caja", "caja", "123", "caja"),
            ("Mesero", "mesero", "123", "mesero"),
        )
        for name, username, password, role_name in initial_users:
            if not db.scalar(select(User).where(User.username == username)):
                db.add(User(name=name, username=username, password_hash=password_hash.hash(password), role_id=roles[role_name].id))

        if not db.scalar(select(func.count(Product.id))):
            db.add_all([
                Product(name="Café Americano", category="Bebida", price=35, stock=20),
                Product(name="Sandwich", category="Comida", price=55, stock=15),
                Product(name="Latte", category="Bebida", price=48, stock=12),
            ])
        db.commit()


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(engine)
    seed_database()
    yield


app = FastAPI(title="API Aroma Café", version="1.0.0", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])


def product_json(product: Product) -> dict:
    return {"id": product.id, "nombre": product.name, "categoria": product.category,
            "precio": float(product.price), "stock": product.stock, "disponible": product.available}


def order_json(order: Order) -> dict:
    item_names = ", ".join([f"{item.product.name} (x{item.quantity})" for item in order.items]) if order.items else "Sin detalles"
    total_qty = sum([item.quantity for item in order.items]) if order.items else 1
    return {"id": order.id, "mesa": order.table_name, "observaciones": order.observations,
            "producto": item_names, "cantidad": total_qty,
            "total": float(order.total), "estado": order.status,
            "fecha": order.created_at.strftime("%Y-%m-%d") if order.created_at else "",
            "productos": [{"productoId": item.product_id, "nombre": item.product.name,
                           "precio": float(item.unit_price), "cantidad": item.quantity,
                           "subtotal": float(item.subtotal)} for item in order.items]}


def user_json(user: User) -> dict:
    role_map = {"admin": "Administrador", "cocina": "Cocina", "caja": "Caja", "mesero": "Mesero"}
    return {
        "id": user.id,
        "nombre": user.name,
        "usuario": user.username,
        "username": user.username,
        "password": "",
        "rol": role_map.get(user.role.name, user.role.name),
        "activo": user.active
    }


def build_items(db: Session, requested_items) -> tuple[list[tuple[Product, int, Decimal]], Decimal]:
    result = []
    total = Decimal("0")
    for requested in requested_items:
        prod_id = getattr(requested, "productoId", None) if not isinstance(requested, dict) else requested.get("productoId")
        prod_name = getattr(requested, "producto", None) if not isinstance(requested, dict) else (requested.get("producto") or requested.get("nombre"))
        qty = int(getattr(requested, "cantidad", 1) if not isinstance(requested, dict) else (requested.get("cantidad") or 1))

        product = None
        if prod_id:
            product = db.get(Product, int(prod_id))
        if not product and prod_name:
            product = db.scalar(select(Product).where(Product.name.ilike(f"%{str(prod_name).strip()}%")))
        if not product:
            product = db.scalar(select(Product))
        if not product:
            continue

        subtotal = product.price * qty
        result.append((product, qty, subtotal))
        total += subtotal
    return result, total


@app.get("/")
def root():
    return {"message": "API Aroma Café funcionando"}


@app.get("/health")
def health(db: Session = Depends(get_db)):
    db.execute(select(1))
    return {"status": "ok", "database": "connected"}


@app.post("/api/auth/login")
@app.post("/api/login")
def login(data: LoginRequest, db: Session = Depends(get_db)):
    user = db.scalar(select(User).where(func.lower(User.username) == data.username.strip().lower(), User.active.is_(True)))
    if not user or not password_hash.verify(data.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Credenciales incorrectas")
    return {"token": create_token(user), "user": user_json(user)}


@app.get("/api/auth/me")
def me(user: User = Depends(current_user)):
    return user_json(user)


# ---- PRODUCTOS ----
@app.get("/api/productos")
@app.get("/api/cocina/productos")
def list_products(q: str = Query(default=""), db: Session = Depends(get_db), user: User = Depends(current_user)):
    products = db.scalars(select(Product).where(Product.name.ilike(f"%{q.strip()}%")).order_by(Product.id)).all()
    return [product_json(product) for product in products]


@app.post("/api/productos", status_code=201)
@app.post("/api/cocina/productos", status_code=201)
def create_product(data: ProductInput, db: Session = Depends(get_db), user: User = Depends(current_user)):
    product = Product(name=data.nombre.strip(), category=data.categoria.strip(), price=data.precio, stock=data.stock, available=data.disponible)
    db.add(product); db.commit(); db.refresh(product)
    return product_json(product)


@app.put("/api/productos/{product_id}")
@app.put("/api/cocina/productos/{product_id}")
def update_product(product_id: int, data: ProductUpdate, db: Session = Depends(get_db), user: User = Depends(current_user)):
    product = db.get(Product, product_id)
    if not product: raise HTTPException(status_code=404, detail="Producto no encontrado")
    changes = data.model_dump(exclude_unset=True)
    mapping = {"nombre": "name", "categoria": "category", "precio": "price", "stock": "stock", "disponible": "available"}
    for key, value in changes.items():
        if value is not None:
            setattr(product, mapping[key], value.strip() if isinstance(value, str) else value)
    db.commit(); db.refresh(product)
    return product_json(product)


@app.delete("/api/productos/{product_id}")
@app.delete("/api/cocina/productos/{product_id}")
def delete_product(product_id: int, db: Session = Depends(get_db), user: User = Depends(current_user)):
    product = db.get(Product, product_id)
    if not product: raise HTTPException(status_code=404, detail="Producto no encontrado")
    db.delete(product); db.commit()
    return {"msg": "Producto eliminado"}


# ---- PEDIDOS ----
@app.get("/api/pedidos")
@app.get("/api/mesero/pedidos")
def list_orders(db: Session = Depends(get_db), user: User = Depends(current_user)):
    return [order_json(order) for order in db.scalars(select(Order).order_by(Order.id)).unique().all()]


@app.post("/api/pedidos", status_code=201)
@app.post("/api/mesero/pedidos", status_code=201)
def create_order(data: OrderInput, db: Session = Depends(get_db), user: User = Depends(current_user)):
    if data.productosPedido:
        items, total = build_items(db, data.productosPedido)
    elif data.producto:
        product = db.scalar(select(Product).where(Product.name.ilike(f"%{data.producto.strip()}%")))
        if not product:
            product = db.scalar(select(Product))
        if not product:
            product = Product(name=data.producto.strip(), category="General", price=Decimal(str(data.total or 0)), stock=99)
            db.add(product); db.flush()
        qty = data.cantidad or 1
        tot = Decimal(str(data.total)) if data.total else (product.price * qty)
        items = [(product, qty, tot)]
        total = tot
    else:
        raise HTTPException(status_code=400, detail="Debe especificar productos para el pedido")

    order = Order(table_name=data.mesa.strip() if isinstance(data.mesa, str) and data.mesa else f"Mesa {data.mesa}", observations=(data.observaciones or "").strip(), total=total, waiter_id=user.id, status=data.estado or "pendiente")
    db.add(order); db.flush()
    for product, quantity, subtotal in items:
        db.add(OrderItem(order_id=order.id, product_id=product.id, quantity=quantity, unit_price=product.price, subtotal=subtotal))
        if product.stock >= quantity:
            product.stock -= quantity
    sale = Sale(concept=f"Pedido mesa {order.table_name}", amount=total, order_id=order.id)
    db.add(sale); db.flush()
    for product, quantity, subtotal in items:
        db.add(SaleItem(sale_id=sale.id, product_id=product.id, quantity=quantity, unit_price=product.price, subtotal=subtotal))
    db.commit(); db.refresh(order)
    return order_json(order)


@app.put("/api/pedidos/{order_id}")
@app.put("/api/mesero/pedidos/{order_id}")
def update_order(order_id: int, data: dict, db: Session = Depends(get_db), user: User = Depends(current_user)):
    order = db.get(Order, order_id)
    if not order: raise HTTPException(status_code=404, detail="Pedido no encontrado")
    if "mesa" in data: order.table_name = str(data["mesa"])
    if "estado" in data: order.status = data["estado"]
    if "observaciones" in data: order.observations = str(data["observaciones"])

    if "productosPedido" in data and isinstance(data["productosPedido"], list) and len(data["productosPedido"]) > 0:
        order.items.clear()
        total_acc = Decimal("0")
        for item_data in data["productosPedido"]:
            prod_id = item_data.get("productoId")
            prod_name = item_data.get("producto") or item_data.get("nombre")
            qty = int(item_data.get("cantidad") or 1)
            product = None
            if prod_id:
                product = db.get(Product, int(prod_id))
            if not product and prod_name:
                product = db.scalar(select(Product).where(Product.name.ilike(f"%{str(prod_name).strip()}%")))
            if not product:
                product = db.scalar(select(Product))
            if product:
                subtot = product.price * qty
                order.items.append(OrderItem(order_id=order.id, product_id=product.id, quantity=qty, unit_price=product.price, subtotal=subtot))
                total_acc += subtot
        if total_acc > 0:
            order.total = total_acc
    elif "producto" in data and data["producto"]:
        product_name = str(data["producto"]).strip()
        product = db.scalar(select(Product).where(Product.name.ilike(f"%{product_name}%")))
        if not product:
            product = db.scalar(select(Product))
        if product:
            qty = int(data.get("cantidad") or (order.items[0].quantity if order.items else 1))
            if order.items:
                order.items[0].product_id = product.id
                order.items[0].quantity = qty
                order.items[0].unit_price = product.price
                order.items[0].subtotal = product.price * qty
            else:
                db.add(OrderItem(order_id=order.id, product_id=product.id, quantity=qty, unit_price=product.price, subtotal=product.price * qty))
            order.total = product.price * qty

    if "total" in data and data["total"] is not None and data["total"] != "" and ("productosPedido" not in data):
        order.total = Decimal(str(data["total"]))

    linked_sales = db.scalars(select(Sale).where(Sale.order_id == order.id)).all()
    for sale in linked_sales:
        sale.amount = order.total

    db.commit(); db.refresh(order)
    return order_json(order)



@app.delete("/api/pedidos/{order_id}")
@app.delete("/api/mesero/pedidos/{order_id}")
def delete_order(order_id: int, db: Session = Depends(get_db), user: User = Depends(current_user)):
    order = db.get(Order, order_id)
    if not order: raise HTTPException(status_code=404, detail="Pedido no encontrado")
    linked_sales = db.scalars(select(Sale).where(Sale.order_id == order_id)).all()
    for sale in linked_sales:
        db.delete(sale)
    db.delete(order); db.commit()
    return {"msg": "Pedido eliminado"}


# ---- CAJA Y FINANZAS ----
@app.get("/api/caja/resumen")
def cash_summary(db: Session = Depends(get_db), user: User = Depends(current_user)):
    sales = Decimal(db.scalar(select(func.coalesce(func.sum(Sale.amount), 0))))
    expenses = Decimal(db.scalar(select(func.coalesce(func.sum(Expense.amount), 0))))
    return {"ventas": float(sales), "gastos": float(expenses), "ganancias": float(sales - expenses),
            "totalVentas": db.scalar(select(func.count(Sale.id))), "totalGastos": db.scalar(select(func.count(Expense.id)))}


@app.get("/api/caja/ventas")
def list_sales(db: Session = Depends(get_db), user: User = Depends(current_user)):
    sales = db.scalars(select(Sale).order_by(Sale.id)).all()
    return [{"id": sale.id, "concepto": sale.concept, "monto": float(sale.amount),
             "fecha": sale.created_at.strftime("%d/%m/%Y %H:%M") if sale.created_at else ""} for sale in sales]


@app.get("/api/caja/gastos")
@app.get("/api/gastos")
def list_expenses(db: Session = Depends(get_db), user: User = Depends(current_user)):
    expenses = db.scalars(select(Expense).order_by(Expense.id)).all()
    return [{"id": expense.id, "motivo": expense.reason, "proveedor": expense.supplier,
             "monto": float(expense.amount), "fecha": expense.created_at.strftime("%d/%m/%Y") if expense.created_at else ""} for expense in expenses]


@app.post("/api/caja/venta")
@app.post("/api/ventas")
def create_sale(data: SaleInput, db: Session = Depends(get_db), user: User = Depends(current_user)):
    items, total = build_items(db, data.productosVenta)
    sale = Sale(concept=data.concepto.strip() or "Venta directa", amount=total, cashier_id=user.id)
    db.add(sale); db.flush()
    for product, quantity, subtotal in items:
        if product.stock >= quantity:
            product.stock -= quantity
        db.add(SaleItem(sale_id=sale.id, product_id=product.id, quantity=quantity, unit_price=product.price, subtotal=subtotal))
    db.commit(); db.refresh(sale)
    return {"id": sale.id, "concepto": sale.concept, "monto": float(sale.amount)}


@app.post("/api/caja/gasto", status_code=201)
@app.post("/api/caja/gastos", status_code=201)
@app.post("/api/gastos", status_code=201)
def create_expense(data: ExpenseInput, db: Session = Depends(get_db), user: User = Depends(current_user)):
    expense = Expense(reason=data.motivo.strip(), supplier=data.proveedor.strip() or "Sin proveedor", amount=data.monto, user_id=user.id)
    db.add(expense); db.commit(); db.refresh(expense)
    return {"id": expense.id, "motivo": expense.reason, "proveedor": expense.supplier, "monto": float(expense.amount)}


@app.put("/api/caja/gastos/{expense_id}")
@app.put("/api/gastos/{expense_id}")
def update_expense(expense_id: int, data: dict, db: Session = Depends(get_db), user: User = Depends(current_user)):
    expense = db.get(Expense, expense_id)
    if not expense: raise HTTPException(status_code=404, detail="Gasto no encontrado")
    if "motivo" in data and data["motivo"]: expense.reason = str(data["motivo"]).strip()
    if "proveedor" in data and data["proveedor"]: expense.supplier = str(data["proveedor"]).strip()
    if "monto" in data and data["monto"] is not None: expense.amount = Decimal(str(data["monto"]))
    db.commit(); db.refresh(expense)
    return {"id": expense.id, "motivo": expense.reason, "proveedor": expense.supplier, "monto": float(expense.amount)}


@app.delete("/api/caja/gastos/{expense_id}")
@app.delete("/api/gastos/{expense_id}")
def delete_expense(expense_id: int, db: Session = Depends(get_db), user: User = Depends(current_user)):
    expense = db.get(Expense, expense_id)
    if not expense: raise HTTPException(status_code=404, detail="Gasto no encontrado")
    db.delete(expense); db.commit()
    return {"msg": "Gasto eliminado"}


# ---- DASHBOARD & REPORTES ----
@app.get("/api/dashboard")
def dashboard(db: Session = Depends(get_db), user: User = Depends(current_user)):
    sales_total = Decimal(db.scalar(select(func.coalesce(func.sum(Sale.amount), 0))))
    expenses_total = Decimal(db.scalar(select(func.coalesce(func.sum(Expense.amount), 0))))
    order_count = db.scalar(select(func.count(Order.id)))
    product_count = db.scalar(select(func.count(Product.id)).where(Product.available.is_(True)))

    categories_raw = db.execute(select(Product.category, func.count(Product.id)).group_by(Product.category)).all()
    categories = {cat: count for cat, count in categories_raw if cat}

    status_raw = db.execute(select(Order.status, func.count(Order.id)).group_by(Order.status)).all()
    status_dict = {st: count for st, count in status_raw if st}

    top_products_raw = db.execute(
        select(Product.name, func.sum(OrderItem.quantity), func.sum(OrderItem.subtotal))
        .join(OrderItem, Product.id == OrderItem.product_id)
        .group_by(Product.name)
        .order_by(func.sum(OrderItem.quantity).desc())
    ).all()

    top_products = [{"nombre": name, "cantidad": int(qty or 0), "monto": float(subtot or 0)} for name, qty, subtot in top_products_raw]

    return {
        "ventas": float(sales_total),
        "gastos": float(expenses_total),
        "ganancias": float(sales_total - expenses_total),
        "pedidos": order_count,
        "productos": product_count,
        "pedidosPendientes": db.scalar(select(func.count(Order.id)).where(Order.status == "pendiente")),
        "productosActivos": product_count,
        "usuariosActivos": db.scalar(select(func.count(User.id)).where(User.active.is_(True))),
        "categorias": categories,
        "pedidosPorEstado": status_dict,
        "productosMasVendidos": top_products,
        "stockCritico": [product_json(p) for p in db.scalars(select(Product).where(Product.stock <= 5)).all()]
    }


@app.get("/api/inventario")
def inventory_report(db: Session = Depends(get_db), user: User = Depends(current_user)):
    products = db.scalars(select(Product).order_by(Product.id)).all()
    return [product_json(p) for p in products]


# ---- USUARIOS ----
@app.get("/api/usuarios")
@app.get("/api/users")
def list_users(db: Session = Depends(get_db), user: User = Depends(current_user)):
    return [user_json(item) for item in db.scalars(select(User).order_by(User.id)).all()]


@app.post("/api/usuarios", status_code=201)
@app.post("/api/users", status_code=201)
def create_user(data: UserInput, db: Session = Depends(get_db), user: User = Depends(current_user)):
    username_val = (data.usuario or data.username or "").strip()
    if not username_val: raise HTTPException(status_code=400, detail="Debe especificar nombre de usuario")
    
    rol_clean = data.rol.strip().lower()
    if rol_clean == "administrador": rol_clean = "admin"
    
    role = db.scalar(select(Role).where(Role.name == rol_clean))
    if not role:
        role = db.scalar(select(Role).where(Role.name == "admin"))
    
    if db.scalar(select(User).where(func.lower(User.username) == username_val.lower())):
        raise HTTPException(status_code=409, detail="El usuario ya existe")
        
    new_user = User(name=data.nombre.strip(), username=username_val, password_hash=password_hash.hash(data.password), role_id=role.id)
    db.add(new_user); db.commit(); db.refresh(new_user)
    return user_json(new_user)


@app.put("/api/usuarios/{user_id}")
@app.put("/api/users/{user_id}")
def update_user(user_id: int, data: UserUpdate, db: Session = Depends(get_db), admin: User = Depends(current_user)):
    user = db.get(User, user_id)
    if not user: raise HTTPException(status_code=404, detail="Usuario no encontrado")
    if data.nombre is not None: user.name = data.nombre.strip()
    username_val = data.usuario or data.username
    if username_val is not None: user.username = username_val.strip()
    if data.password is not None and data.password.strip():
        user.password_hash = password_hash.hash(data.password)
    if data.rol is not None:
        rol_clean = data.rol.strip().lower()
        if rol_clean == "administrador": rol_clean = "admin"
        role = db.scalar(select(Role).where(Role.name == rol_clean))
        if role: user.role_id = role.id
    if data.activo is not None: user.active = data.activo
    db.commit(); db.refresh(user)
    return user_json(user)


@app.delete("/api/usuarios/{user_id}")
@app.delete("/api/users/{user_id}")
def delete_user(user_id: int, db: Session = Depends(get_db), admin: User = Depends(current_user)):
    user = db.get(User, user_id)
    if not user: raise HTTPException(status_code=404, detail="Usuario no encontrado")
    db.delete(user); db.commit()
    return {"msg": "Usuario eliminado"}

