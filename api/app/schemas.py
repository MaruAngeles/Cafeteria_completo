from pydantic import BaseModel, Field

class LoginRequest(BaseModel):
    username: str = Field(min_length=1, max_length=50)
    password: str = Field(min_length=1, max_length=100)

class ProductInput(BaseModel):
    nombre: str = Field(min_length=1, max_length=120)
    categoria: str = Field(min_length=1, max_length=80)
    precio: float = Field(ge=0)
    stock: int = Field(ge=0)
    disponible: bool = True

class ProductUpdate(BaseModel):
    nombre: str | None = None
    categoria: str | None = None
    precio: float | None = Field(default=None, ge=0)
    stock: int | None = Field(default=None, ge=0)
    disponible: bool | None = None

class ItemInput(BaseModel):
    productoId: int
    cantidad: int = Field(gt=0)

class OrderInput(BaseModel):
    mesa: str = "Sin mesa"
    observaciones: str = ""
    productosPedido: list[ItemInput] | None = None
    producto: str | None = None
    cantidad: int | None = None
    total: float | None = None
    estado: str | None = None

class SaleInput(BaseModel):
    concepto: str = "Venta directa"
    productosVenta: list[ItemInput] = Field(min_length=1)

class ExpenseInput(BaseModel):
    motivo: str = Field(min_length=1)
    proveedor: str = "Sin proveedor"
    monto: float = Field(gt=0)

class UserInput(BaseModel):
    nombre: str = Field(min_length=1, max_length=100)
    username: str | None = None
    usuario: str | None = None
    password: str = Field(min_length=1, max_length=100)
    rol: str

class UserUpdate(BaseModel):
    nombre: str | None = None
    password: str | None = Field(default=None, min_length=1, max_length=100)
    rol: str | None = None
    activo: bool | None = None
    usuario: str | None = None
    username: str | None = None

