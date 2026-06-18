import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './App.css';

const API = 'http://localhost:5000/api';

function App() {
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState([]);
  const [address, setAddress] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [user, setUser] = useState(null);
  const [showCart, setShowCart] = useState(false);
  const [activeTab, setActiveTab] = useState('shop');
  const [editingProduct, setEditingProduct] = useState(null);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);
  const [orders, setOrders] = useState([]);
  const [users, setUsers] = useState([]);
  const [adminSubTab, setAdminSubTab] = useState('products');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    if (token) {
      const userData = JSON.parse(localStorage.getItem('user') || '{}');
      setUser(userData);
      fetchProducts();
    }
  }, [token]);

  useEffect(() => {
    if (token && activeTab === 'admin' && user?.role === 'admin') {
      fetchOrders();
      fetchUsers();
    }
  }, [token, activeTab, adminSubTab]);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API}/products`);
      setProducts(res.data);
    } catch (error) {
      showToast('Failed to load products', 'error');
    }
    setLoading(false);
  };
  const filteredProducts = products.filter(product =>
  product.name.toLowerCase().includes(searchTerm.toLowerCase())
);

  const fetchOrders = async () => {
    try {
      const res = await axios.get(`${API}/admin/orders`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setOrders(res.data);
    } catch (error) {
      console.error('Error fetching orders:', error);
    }
  };

  const fetchUsers = async () => {
    try {
      const res = await axios.get(`${API}/admin/users`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setUsers(res.data);
    } catch (error) {
      console.error('Error fetching users:', error);
    }
  };

  const register = async () => {
    if (!name || !email || !password) {
      showToast('Please fill all fields', 'error');
      return;
    }
    try {
      const res = await axios.post(`${API}/auth/register`, { name, email, password });
      localStorage.setItem('token', res.data.token);
      localStorage.setItem('user', JSON.stringify(res.data.user));
      setToken(res.data.token);
      setUser(res.data.user);
      showToast('Account created successfully!', 'success');
    } catch (err) {
      showToast('Registration failed', 'error');
    }
  };

  const login = async () => {
    if (!email || !password) {
      showToast('Please enter email and password', 'error');
      return;
    }
    try {
      const res = await axios.post(`${API}/auth/login`, { email, password });
      localStorage.setItem('token', res.data.token);
      localStorage.setItem('user', JSON.stringify(res.data.user));
      setToken(res.data.token);
      setUser(res.data.user);
      showToast('Welcome back!', 'success');
    } catch (err) {
      showToast('Login failed', 'error');
    }
  };

  const addToCart = (product) => {
  setCart(prevCart => {
    const existing = prevCart.find(item => item.id === product._id);
    if (existing) {
      return prevCart.map(item =>
        item.id === product._id
          ? { ...item, quantity: item.quantity + 1 }
          : item
      );
    } else {
      return [...prevCart, {
        id: product._id,
        name: product.name,
        price: product.price,
        quantity: 1
      }];
    }
  });
  showToast(`Added ${product.name} to cart`, 'success');
};
const increaseQuantity = (id) => {
  setCart(prevCart => {
    return prevCart.map(item => {
      if (item.id === id) {
        return { ...item, quantity: item.quantity + 1 };
      }
      return item;
    });
  });
};

const decreaseQuantity = (id) => {
  setCart(prevCart => {
    return prevCart.reduce((newCart, item) => {
      if (item.id === id) {
        if (item.quantity === 1) {
          return newCart;
        }
        return [...newCart, { ...item, quantity: item.quantity - 1 }];
      }
      return [...newCart, item];
    }, []);
  });
};
  const removeFromCart = (id) => {
  setCart(prevCart => prevCart.filter(item => item.id !== id));
  showToast('Item removed from cart', 'success');
};
const placeOrder = async () => {
  if (!address) {
    showToast('Please enter shipping address', 'error');
    return;
  }
  if (cart.length === 0) {
    showToast('Your cart is empty', 'error');
    return;
  }
  
  setLoading(true);
  try {
    const orderData = {
      items: cart.map(item => ({ 
        productId: item.id,
        name: item.name, 
        price: item.price, 
        quantity: item.quantity 
      })),
      address: address,
      discounts: []
    };
    
    await axios.post(`${API}/orders`, orderData, {
      headers: { Authorization: `Bearer ${token}` }
    });
    
    showToast('Order placed successfully!', 'success');
    setCart([]);
    setAddress('');
    setShowCart(false);
  } catch (err) {
    showToast('Order failed: ' + (err.response?.data?.error || err.message), 'error');
  }
  setLoading(false);
};
  
  const createProduct = async (productData) => {
    try {
      await axios.post(`${API}/admin/products`, productData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchProducts();
      setEditingProduct(null);
      showToast('Product added successfully!', 'success');
    } catch (error) {
      showToast('Failed to add product', 'error');
    }
  };

  const updateProduct = async (id, productData) => {
    try {
      await axios.put(`${API}/admin/products/${id}`, productData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchProducts();
      setEditingProduct(null);
      showToast('Product updated!', 'success');
    } catch (error) {
      showToast('Update failed', 'error');
    }
  };

  const deleteProduct = async (id) => {
    if (window.confirm('Delete this product?')) {
      try {
        await axios.delete(`${API}/admin/products/${id}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        fetchProducts();
        showToast('Product deleted', 'success');
      } catch (error) {
        showToast('Delete failed', 'error');
      }
    }
  };

  const updateOrderStatus = async (orderId, status) => {
    try {
      await axios.put(`${API}/admin/orders/${orderId}/status`, { status }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchOrders();
      showToast('Order status updated!', 'success');
    } catch (error) {
      showToast('Update failed', 'error');
    }
  };

  const deleteOrder = async (orderId) => {
    if (window.confirm('Delete this order?')) {
      try {
        await axios.delete(`${API}/admin/orders/${orderId}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        fetchOrders();
        showToast('Order deleted', 'success');
      } catch (error) {
        showToast('Delete failed', 'error');
      }
    }
  };

  const deleteUser = async (userId) => {
    if (window.confirm('Delete this user?')) {
      try {
        await axios.delete(`${API}/admin/users/${userId}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        fetchUsers();
        showToast('User deleted', 'success');
      } catch (error) {
        showToast('Delete failed', 'error');
      }
    }
  };

  const convertToPKR = (usdPrice) => {
    return Math.round(usdPrice * 280);
  };

  const total = cart.reduce((sum, i) => sum + (i.price * i.quantity), 0);
  const totalPKR = convertToPKR(total);
  const itemCount = cart.reduce((sum, i) => sum + i.quantity, 0);

  if (!token) {
    return (
      <div style={styles.loginContainer}>
        <div style={styles.loginCard}>
          <img src="/images/logo.jpeg" alt="Prime Bazar" style={styles.logoImage} onError={(e) => { e.target.style.display = 'none'; }} />
          <h1 style={styles.brand}>Prime <span style={{ color: '#1a2a6c' }}>Bazar</span></h1>
          <p style={styles.tagline}>Your Premium Shopping Destination</p>
          <input type="text" placeholder="Full Name" value={name} onChange={e => setName(e.target.value)} style={styles.input} />
          <input type="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} style={styles.input} />
          <input type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} style={styles.input} />
          <button onClick={register} style={styles.primaryBtn}>Create Account</button>
          <div style={styles.divider}><span style={styles.dividerLine}></span><span style={styles.dividerText}>or</span><span style={styles.dividerLine}></span></div>
          <button onClick={login} style={styles.secondaryBtn}>Sign In</button>
        </div>
        {toast && <div className="toast" style={{ background: toast.type === 'success' ? '#2ecc71' : '#e74c3c' }}>{toast.message}</div>}
      </div>
    );
  }

  return (
    <div>
      <header style={styles.header}>
        <div style={styles.headerContent}>
          <div style={styles.logoSection} onClick={() => setActiveTab('shop')}>
            <img src="/images/logo.jpeg" alt="Prime Bazar" style={styles.logoImageSmall} onError={(e) => { e.target.style.display = 'none'; }} />
            <span style={styles.brandSmall}>Prime Bazar</span>
          </div>
           <input
    type="text"
    placeholder="Search products..."
    value={searchTerm}
    onChange={(e) => setSearchTerm(e.target.value)}
    style={styles.searchInput}
  />
          <div style={styles.nav}>
            <button onClick={() => setActiveTab('shop')} style={{ ...styles.navBtn, ...(activeTab === 'shop' ? styles.navBtnActive : {}) }}>Shop</button>
            {user?.role === 'admin' && (
              <button onClick={() => setActiveTab('admin')} style={{ ...styles.navBtn, ...(activeTab === 'admin' ? styles.navBtnActive : {}) }}>Admin</button>
            )}
            <button style={styles.cartIconBtn} onClick={() => setShowCart(!showCart)}>
              🛒{itemCount > 0 && <span style={styles.cartBadge}>{itemCount}</span>}
            </button>
            <button style={styles.logoutBtn} onClick={() => { localStorage.clear(); setToken(null); setUser(null); showToast('Logged out', 'success'); }}>Logout</button>
          </div>
        </div>
      </header>

      {activeTab === 'shop' && (
        <>
          <section style={styles.hero}>
  <div style={styles.heroContent}>
    <h1 style={styles.heroTitle}>Welcome to Prime Bazar</h1>
    <p style={styles.heroSubtitle}>Discover premium products at unbeatable prices</p>
    <button style={styles.heroBtn} onClick={() => document.getElementById('products-section').scrollIntoView({ behavior: 'smooth' })}>Shop Now →</button>
  </div>
</section>
          <section id="products-section" style={styles.productsSection}>
            <h2 style={styles.sectionTitle}>Featured Products</h2>
            {loading ? (
              <div className="spinner"></div>
            ) : (
              <div style={styles.productsGrid}>
                {filteredProducts.map(p => (
                  <div key={p._id} className="product-card" style={styles.productCard}>
                    {p.image ? (
                      <img src={`http://localhost:5000${p.image}`} alt={p.name} style={styles.productImage} />
                    ) : (
                      <div style={styles.productIcon}>{p.type === 'physical' ? '📦' : p.type === 'digital' ? '📱' : '⚙️'}</div>
                    )}
                    <h3 style={styles.productName}>{p.name}</h3>
                    <p style={styles.productPrice}>₨ {convertToPKR(p.price).toLocaleString()}</p>
                    <p style={styles.productDesc}>{p.description || 'Premium quality product'}</p>
                    <button onClick={() => addToCart(p)} style={styles.addBtn}>Add to Cart</button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}

      {activeTab === 'admin' && user?.role === 'admin' && (
        <section style={styles.adminSection}>
          <h2 style={styles.sectionTitle}>Admin Dashboard</h2>
          {/* Stats Cards */}
<div style={styles.statsContainer}>
  <div style={styles.statCard}>
    <h3>Total Orders</h3>
    <p style={styles.statNumber}>{orders.length}</p>
  </div>
  <div style={styles.statCard}>
    <h3>Total Products</h3>
    <p style={styles.statNumber}>{products.length}</p>
  </div>
  <div style={styles.statCard}>
    <h3>Total Users</h3>
    <p style={styles.statNumber}>{users.length}</p>
  </div>
  <div style={styles.statCard}>
    <h3>Total Revenue</h3>
    <p style={styles.statNumber}>₨ {orders.reduce((sum, order) => sum + (order.totalAmount || 0), 0).toLocaleString()}</p>
  </div>
</div>

          <div style={styles.adminTabs}>
            <button onClick={() => setAdminSubTab('products')} style={{ ...styles.adminTabBtn, ...(adminSubTab === 'products' ? styles.adminTabBtnActive : {}) }}>Products</button>
            <button onClick={() => { setAdminSubTab('orders'); fetchOrders(); }} style={{ ...styles.adminTabBtn, ...(adminSubTab === 'orders' ? styles.adminTabBtnActive : {}) }}>Orders</button>
            <button onClick={() => { setAdminSubTab('users'); fetchUsers(); }} style={{ ...styles.adminTabBtn, ...(adminSubTab === 'users' ? styles.adminTabBtnActive : {}) }}>Users</button>
          </div>

          {adminSubTab === 'products' && (
            <>
              <div style={styles.adminCard}>
                <h3>Add New Product</h3>
                <ProductForm onSubmit={createProduct} />
              </div>
              <div style={styles.adminCard}>
                <h3>Manage Products</h3>
                <div style={styles.adminProductsGrid}>
                  {products.map(p => (
                    <div key={p._id} style={styles.adminProductCard}>
                      {editingProduct === p._id ? (
                        <ProductForm product={p} onSubmit={(data) => updateProduct(p._id, data)} onCancel={() => setEditingProduct(null)} />
                      ) : (
                        <>
                          <h4>{p.name}</h4>
                          <p>₨ {convertToPKR(p.price).toLocaleString()} | Stock: {p.stock || 10}</p>
                          <button onClick={() => setEditingProduct(p._id)} style={styles.editBtn}>Edit</button>
                          <button onClick={() => deleteProduct(p._id)} style={styles.deleteBtn}>Delete</button>
                        </>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {adminSubTab === 'orders' && (
            <div style={styles.adminCard}>
              <h3>All Orders</h3>
              {orders.length === 0 ? (
                <p>No orders yet</p>
              ) : (
                <div style={styles.ordersList}>
                  {orders.map(order => (
                    <div key={order._id} style={styles.orderCard}>
                      <div style={styles.orderHeader}>
                        <strong>Order ID: {order.orderId}</strong>
                        <span style={{ ...styles.orderStatus, background: order.status === 'paid' ? '#2ecc71' : order.status === 'shipped' ? '#3498db' : '#f39c12' }}>{order.status || 'pending'}</span>
                      </div>
                      <div style={styles.orderDetails}>
                        <p><strong>Customer:</strong> {order.userId?.name || 'Unknown'}</p>
                        <p><strong>Email:</strong> {order.userId?.email || 'N/A'}</p>
                        <p><strong>Address:</strong> {order.address}</p>
                        <p><strong>Total:</strong> ₨ {order.totalAmount?.toLocaleString() || 0}</p>
                        <p><strong>Date:</strong> {new Date(order.createdAt).toLocaleString()}</p>
                        <p><strong>Items:</strong></p>
                        <ul>
                          {order.items?.map((item, idx) => (
                            <li key={idx}>{item.productName} x {item.quantity} = ₨ {(item.price * item.quantity).toLocaleString()}</li>
                          ))}
                        </ul>
                      </div>
                      <div style={styles.orderActions}>
                        <select onChange={(e) => updateOrderStatus(order._id, e.target.value)} defaultValue={order.status || 'pending'} style={styles.statusSelect}>
                          <option value="pending">Pending</option>
                          <option value="paid">Paid</option>
                          <option value="shipped">Shipped</option>
                          <option value="delivered">Delivered</option>
                        </select>
                        <button onClick={() => deleteOrder(order._id)} style={styles.deleteBtn}>Delete Order</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {adminSubTab === 'users' && (
            <div style={styles.adminCard}>
              <h3>Registered Users</h3>
              {users.length === 0 ? (
                <p>No users yet</p>
              ) : (
                <div style={styles.usersList}>
                  {users.map(user => (
                    <div key={user._id} style={styles.userCard}>
                      <div style={styles.userInfo}>
                        <strong>{user.name}</strong>
                        <p>Email: {user.email}</p>
                        <p>Role: {user.role}</p>
                        <p>Joined: {new Date(user.createdAt).toLocaleDateString()}</p>
                      </div>
                      {user.role !== 'admin' && (
                        <button onClick={() => deleteUser(user._id)} style={styles.deleteBtn}>Delete User</button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {showCart && (
        <div style={styles.cartOverlay} onClick={() => setShowCart(false)}>
          <div className="cart-sidebar" style={styles.cartSidebar} onClick={e => e.stopPropagation()}>
            <div style={styles.cartHeader}>
              <h3>Shopping Cart ({itemCount} items)</h3>
              <button onClick={() => setShowCart(false)} style={styles.closeCart}>✕</button>
            </div>
            {cart.length === 0 ? (
              <p style={styles.emptyCart}>Your cart is empty</p>
            ) : (
              <>
                <div style={styles.cartItems}>
                  {cart.map(item => (
  <div key={item.id} style={styles.cartItem}>
    <div style={styles.cartItemInfo}>
      <h4>{item.name}</h4>
      <p>Rs {convertToPKR(item.price).toLocaleString()} each</p>
    </div>
    <div style={styles.cartItemControls}>
      <button onClick={() => decreaseQuantity(item.id)} style={styles.qtyBtn}>-</button>
      <span style={styles.qtyValue}>{item.quantity}</span>
      <button onClick={() => increaseQuantity(item.id)} style={styles.qtyBtn}>+</button>
      <button onClick={() => removeFromCart(item.id)} style={styles.removeCartBtn}>🗑️</button>
    </div>
    <div style={styles.cartItemTotal}>
      <strong>Rs {convertToPKR(item.price * item.quantity).toLocaleString()}</strong>
    </div>
  </div>
))}
                </div>
                <div style={styles.cartFooter}>
                  <div style={styles.cartTotal}>
                    <span>Total:</span>
                    <strong>₨ {totalPKR.toLocaleString()}</strong>
                  </div>
                  <textarea placeholder="Shipping Address" value={address} onChange={e => setAddress(e.target.value)} style={styles.addressInput} rows="2"></textarea>
                  <button onClick={placeOrder} style={styles.checkoutBtn}>Checkout →</button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* FOOTER */}
      <footer style={styles.footer}>
        <div style={styles.footerContent}>
          <div style={styles.footerSection}>
            <h4 style={styles.footerSectionH4}>Prime Bazar</h4>
            <p>Your Premium Shopping Destination</p>
            <p>Quality products at unbeatable prices</p>
          </div>
          <div style={styles.footerSection}>
            <h4 style={styles.footerSectionH4}>Contact Info</h4>
            <p>📧 support@primebazar.com</p>
            <p>📞 +92 300 1234567</p>
            <p>📍  Attock,Pakistan</p>
          </div>
          <div style={styles.footerSection}>
            <h4 style={styles.footerSectionH4}>Follow Us On</h4>
            <p>Facebook | Instagram | Twitter</p>
            <p>Stay connected for updates</p>
          </div>
        </div>
        <div style={styles.footerBottom}>
          <p>© 2025 Prime Bazar. All rights reserved. | Designed for premium shopping</p>
        </div>
      </footer>

      {toast && <div className="toast" style={{ background: toast.type === 'success' ? '#2ecc71' : '#e74c3c' }}>{toast.message}</div>}
    </div>
  );
}

const ProductForm = ({ product, onSubmit, onCancel }) => {
  const [name, setName] = useState(product?.name || '');
  const [price, setPrice] = useState(product?.price || '');
  const [description, setDescription] = useState(product?.description || '');
  const [stock, setStock] = useState(product?.stock || 10);
  const [type, setType] = useState(product?.type || 'physical');
  const [image, setImage] = useState(product?.image || '');
  const [uploading, setUploading] = useState(false);

  const convertToPKR = (usdPrice) => {
    return Math.round(usdPrice * 280);
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('image', file);
    setUploading(true);
    try {
      const token = localStorage.getItem('token');
      const res = await axios.post('http://localhost:5000/api/admin/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data', Authorization: `Bearer ${token}` }
      });
      setImage(res.data.imageUrl);
      alert('Image uploaded successfully!');
    } catch (error) {
      alert('Image upload failed');
    }
    setUploading(false);
  };

  const handleSubmit = () => {
    if (!name || !price) return alert('Name and price required');
    onSubmit({ name, price: Number(price), description, stock: Number(stock), type, image });
    if (!product) { setName(''); setPrice(''); setDescription(''); setStock(10); setImage(''); }
  };

  return (
    <div>
      <input placeholder="Product Name" value={name} onChange={e => setName(e.target.value)} style={styles.adminInput} />
      <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
        <input placeholder="Price (USD)" type="number" value={price} onChange={e => setPrice(e.target.value)} style={{ ...styles.adminInput, flex: 1 }} />
        <span style={{ color: '#1a2a6c', fontWeight: 'bold' }}>≈ ₨ {price ? convertToPKR(parseFloat(price)).toLocaleString() : '0'}</span>
      </div>
      <textarea placeholder="Description" value={description} onChange={e => setDescription(e.target.value)} style={styles.adminInput} rows="2"></textarea>
      <input placeholder="Stock" type="number" value={stock} onChange={e => setStock(e.target.value)} style={styles.adminInput} />
      <select value={type} onChange={e => setType(e.target.value)} style={styles.adminInput}>
        <option value="physical">Physical Product</option>
        <option value="digital">Digital Product</option>
        <option value="service">Service</option>
      </select>
      <div style={{ border: '1px dashed #ddd', padding: '15px', borderRadius: '8px', margin: '10px 0' }}>
        <label>Product Image</label>
        {image && (
          <div>
            <img src={`http://localhost:5000${image}`} alt="Product" style={{ width: '100px', height: '100px', objectFit: 'cover' }} />
            <button onClick={() => setImage('')}>Remove</button>
          </div>
        )}
        <input type="file" accept="image/*" onChange={handleImageUpload} />
        {uploading && <span>Uploading...</span>}
      </div>
      <button onClick={handleSubmit} style={styles.saveBtn}>Save</button>
      {onCancel && <button onClick={onCancel} style={styles.cancelBtn}>Cancel</button>}
    </div>
  );
};

const styles = {
  loginContainer: { display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh', background: '#f0f2f5' },
  loginCard: { backgroundColor: '#ffffff', padding: '30px 40px', borderRadius: '20px', width: '400px', textAlign: 'center', boxShadow: '0 10px 40px rgba(0,0,0,0.1)' },
  logoImage: { width: '180px', marginBottom: '5px' },
  brand: { fontSize: '28px', color: '#1a2a6c', marginBottom: '0px' },
  tagline: { color: '#666666', marginBottom: '20px' },
  input: { width: '100%', padding: '12px', margin: '10px 0', border: '1px solid #ddd', borderRadius: '8px', backgroundColor: '#ffffff', color: '#333333' },
  primaryBtn: { width: '100%', padding: '12px', background: '#1a2a6c', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' },
  secondaryBtn: { width: '100%', padding: '12px', background: 'transparent', color: '#1a2a6c', border: '2px solid #1a2a6c', borderRadius: '8px', cursor: 'pointer', marginTop: '10px', marginBottom: '20px', fontWeight: 'bold' },
  divider: { display: 'flex', alignItems: 'center', margin: '20px 0' }, dividerLine: { flex: 1, height: '1px', background: '#ddd' }, dividerText: { padding: '0 10px', color: '#999' },
  header: { background: '#0d1a4a', boxShadow: '0 4px 20px rgba(0,0,0,0.15)', position: 'sticky', top: 0, zIndex: 100 },
  headerContent: { maxWidth: '1200px', margin: '0 auto', padding: '15px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  logoSection: { display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer' },
  logoImageSmall: { width: '45px', height: '45px', borderRadius: '10px' },
  brandSmall: { fontSize: '20px', fontWeight: 'bold', color: '#ffffff' },
  nav: { display: 'flex', alignItems: 'center', gap: '20px' },
  navBtn: { background: 'none', border: 'none', padding: '8px 16px', cursor: 'pointer', fontSize: '14px', borderRadius: '8px', color: '#ffffff', fontWeight: '500' },
  navBtnActive: { background: '#ffd700', color: '#0d1a4a' },
  cartIconBtn: { position: 'relative', background: 'none', border: 'none', fontSize: '24px', cursor: 'pointer', color: '#ffffff' },
  cartBadge: { position: 'absolute', top: '-8px', right: '-12px', background: '#ffd700', color: '#0d1a4a', borderRadius: '50%', padding: '2px 6px', fontSize: '12px', fontWeight: 'bold' },
  logoutBtn: { background: 'none', border: 'none', color: '#ffffff', cursor: 'pointer', padding: '8px 12px', borderRadius: '8px' },
  hero: { backgroundImage: 'url("/images/hero-bg2.jpeg")', backgroundSize: 'cover', backgroundPosition: 'center', color: 'white', padding: '120px 20px', textAlign: 'center' },

heroBtn: {
  padding: '12px 30px',
  background: '#ffd700',
  color: '#1a2a6c',
  border: 'none',
  borderRadius: '30px',
  fontSize: '16px',
  fontWeight: 'bold',
  cursor: 'pointer',
  transition: 'all 0.3s ease',
},
  
  heroContent: { maxWidth: '600px', margin: '0 auto' }, heroTitle: { fontSize: '48px', marginBottom: '20px' }, heroSubtitle: { fontSize: '20px', marginBottom: '30px', opacity: 0.9 },
  productsSection: { maxWidth: '1200px', margin: '0 auto', padding: '60px 20px' }, sectionTitle: { textAlign: 'center', fontSize: '32px', color: '#1a2a6c', marginBottom: '40px' },
  productsGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '30px' },
  productCard: { background: '#ffffff', borderRadius: '15px', padding: '20px', textAlign: 'center', boxShadow: '0 5px 20px rgba(0,0,0,0.08)', transition: 'transform 0.3s', border: '1px solid #eee' },
  productIcon: { fontSize: '60px' }, productImage: { width: '100%', height: '300px', objectFit: 'cover', borderRadius: '10px', marginBottom: '15px' },
  productName: { fontSize: '18px', color: '#333', margin: '10px 0' }, productPrice: { fontSize: '24px', fontWeight: 'bold', color: '#1a2a6c', margin: '10px 0' },
  productDesc: { fontSize: '12px', color: '#888', margin: '10px 0' }, addBtn: { padding: '10px 20px', background: '#1a2a6c', color: 'white', border: 'none', borderRadius: '25px', cursor: 'pointer', width: '100%', fontWeight: 'bold' },
  adminSection: { maxWidth: '1200px', margin: '0 auto', padding: '60px 20px' }, adminCard: { background: '#ffffff', borderRadius: '15px', padding: '20px', marginBottom: '30px', boxShadow: '0 5px 20px rgba(0,0,0,0.08)', border: '1px solid #eee' },
  adminProductsGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '20px' }, adminProductCard: { background: '#f9f9f9', borderRadius: '10px', padding: '15px', border: '1px solid #eee' },
  adminInput: { width: '100%', padding: '10px', margin: '5px 0', border: '1px solid #ddd', borderRadius: '5px', backgroundColor: '#ffffff', color: '#333' },
  saveBtn: { padding: '8px 16px', background: '#2ecc71', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer', marginRight: '10px' },
  editBtn: { padding: '5px 10px', background: '#1a2a6c', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer', marginRight: '5px' },
  deleteBtn: { padding: '5px 10px', background: '#e74c3c', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer' }, cancelBtn: { padding: '8px 16px', background: '#999', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer' },
  cartOverlay: { position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', zIndex: 1000 },
  cartSidebar: { position: 'fixed', right: 0, top: 0, width: '400px', height: '100%', background: '#ffffff', display: 'flex', flexDirection: 'column', boxShadow: '-2px 0 10px rgba(0,0,0,0.1)' },
  cartHeader: { display: 'flex', justifyContent: 'space-between', padding: '20px', borderBottom: '1px solid #eee', color: '#333' }, closeCart: { background: 'none', border: 'none', fontSize: '24px', cursor: 'pointer', color: '#999' },
  cartItems: { flex: 1, overflowY: 'auto', padding: '20px' },
  cartItem: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px', paddingBottom: '15px', borderBottom: '1px solid #eee' },
  cartItemInfo: { flex: 2 }, cartItemControls: { display: 'flex', alignItems: 'center', gap: '10px' }, qtyBtn: { width: '28px', height: '28px', borderRadius: '50%', border: '1px solid #ddd', background: '#f5f5f5', cursor: 'pointer' },
  qtyValue: { minWidth: '30px', textAlign: 'center' }, removeCartBtn: { background: 'none', border: 'none', cursor: 'pointer', fontSize: '16px' }, cartItemTotal: { minWidth: '80px', textAlign: 'right' },
  emptyCart: { textAlign: 'center', padding: '40px', color: '#999' }, cartFooter: { padding: '20px', borderTop: '1px solid #eee' }, cartTotal: { display: 'flex', justifyContent: 'space-between', fontSize: '18px', marginBottom: '15px', color: '#333' },
  addressInput: { width: '100%', padding: '10px', border: '1px solid #ddd', borderRadius: '8px', marginBottom: '15px', fontFamily: 'inherit' }, checkoutBtn: { width: '100%', padding: '14px', background: '#1a2a6c', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' },
  adminTabs: { display: 'flex', gap: '10px', marginBottom: '30px', borderBottom: '1px solid #ddd', paddingBottom: '10px' },
  adminTabBtn: { padding: '10px 20px', background: 'none', border: 'none', cursor: 'pointer', fontSize: '16px', borderRadius: '8px', color: '#666' },
  adminTabBtnActive: { background: '#1a2a6c', color: 'white' },
  ordersList: { display: 'flex', flexDirection: 'column', gap: '20px' }, orderCard: { border: '1px solid #ddd', borderRadius: '10px', padding: '15px', background: '#f9f9f9' },
  orderHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', paddingBottom: '10px', borderBottom: '1px solid #ddd' },
  orderStatus: { padding: '4px 8px', borderRadius: '4px', color: 'white', fontSize: '12px' }, orderDetails: { marginBottom: '10px' }, orderActions: { display: 'flex', gap: '10px', marginTop: '10px' }, statusSelect: { padding: '8px', borderRadius: '5px', border: '1px solid #ddd' },
  usersList: { display: 'flex', flexDirection: 'column', gap: '15px' }, userCard: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', border: '1px solid #ddd', borderRadius: '10px', padding: '15px', background: '#f9f9f9' }, userInfo: { flex: 1 },
  footer: { background: '#0d1a4a', color: '#ffffff', marginTop: '60px', padding: '40px 20px 20px 20px' },
  footerContent: { maxWidth: '1200px', margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '30px', marginBottom: '30px' },
  footerSection: { textAlign: 'left' }, footerSectionH4: { fontSize: '18px', marginBottom: '15px', color: '#ffd700' },
  footerBottom: { textAlign: 'center', paddingTop: '20px', borderTop: '1px solid #2a4a9c', fontSize: '12px', opacity: 0.8 },
  searchInput: {
  padding: '8px 15px',
  border: '1px solid #ddd',
  borderRadius: '20px',
  width: '250px',
  fontSize: '14px',
  outline: 'none',
  backgroundColor: '#f5f5f5',
},
statsContainer: {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
  gap: '20px',
  marginBottom: '30px',
},
statCard: {
  background: 'white',
  padding: '20px',
  borderRadius: '10px',
  textAlign: 'center',
  boxShadow: '0 2px 10px rgba(0,0,0,0.05)',
},
statNumber: {
  fontSize: '32px',
  fontWeight: 'bold',
  color: '#1a2a6c',
  marginTop: '10px',
},
};
export default App;