import { MongoClient } from 'mongodb'
import { v4 as uuidv4 } from 'uuid'
import { NextResponse } from 'next/server'
import nodemailer from 'nodemailer'

// MongoDB connection
let client
let db

async function connectToMongo() {
  if (!client) {
    client = new MongoClient(process.env.MONGO_URL)
    await client.connect()
    db = client.db(process.env.DB_NAME)
  }
  return db
}

// Helper function to handle CORS
function handleCORS(response) {
  response.headers.set('Access-Control-Allow-Origin', process.env.CORS_ORIGINS || '*')
  response.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
  response.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization')
  response.headers.set('Access-Control-Allow-Credentials', 'true')
  return response
}

// OPTIONS handler for CORS
export async function OPTIONS() {
  return handleCORS(new NextResponse(null, { status: 200 }))
}

// Mock Email Service (Nodemailer with placeholder)
async function sendEmail(to, subject, html) {
  // Check if email credentials are configured
  if (!process.env.EMAIL_USER || process.env.EMAIL_USER === 'YOUR_EMAIL@gmail.com') {
    console.log('Email not configured. Mock email sent:', { to, subject })
    return { success: true, mock: true }
  }

  try {
    const transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST,
      port: parseInt(process.env.EMAIL_PORT),
      secure: false,
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASSWORD,
      },
    })

    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to,
      subject,
      html,
    })

    return { success: true, mock: false }
  } catch (error) {
    console.error('Email send error:', error)
    return { success: false, error: error.message }
  }
}

// Generate HTML Invoice
function generateInvoiceHTML(order) {
  const subtotal = order.products.reduce((sum, p) => sum + p.price * p.quantity, 0)
  const shipping = 50
  const total = subtotal + shipping

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Invoice - ${order.orderId}</title>
  <style>
    body { font-family: Arial, sans-serif; max-width: 800px; margin: 40px auto; padding: 20px; }
    .header { text-align: center; border-bottom: 3px solid #333; padding-bottom: 20px; margin-bottom: 30px; }
    .invoice-info { display: flex; justify-content: space-between; margin-bottom: 30px; }
    .customer-info { margin-bottom: 30px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 30px; }
    th, td { padding: 12px; text-align: left; border-bottom: 1px solid #ddd; }
    th { background-color: #f5f5f5; font-weight: bold; }
    .totals { text-align: right; margin-top: 20px; }
    .totals div { margin: 8px 0; }
    .grand-total { font-size: 1.2em; font-weight: bold; margin-top: 15px; padding-top: 15px; border-top: 2px solid #333; }
    .footer { text-align: center; margin-top: 50px; padding-top: 20px; border-top: 1px solid #ddd; color: #666; }
    @media print { body { margin: 0; } }
  </style>
</head>
<body>
  <div class="header">
    <h1>INVOICE</h1>
    <p>TeeShop - Custom T-Shirt Store</p>
  </div>
  
  <div class="invoice-info">
    <div>
      <strong>Invoice Number:</strong> INV-${order.orderId}<br>
      <strong>Order ID:</strong> ${order.orderId}<br>
      <strong>Date:</strong> ${new Date(order.createdAt).toLocaleDateString()}<br>
      <strong>Payment Status:</strong> ${order.paymentStatus}
    </div>
  </div>
  
  <div class="customer-info">
    <h3>Bill To:</h3>
    <strong>${order.customerName}</strong><br>
    ${order.email}<br>
    ${order.phone}<br>
    ${order.shippingAddress.address}<br>
    ${order.shippingAddress.city}, ${order.shippingAddress.state} - ${order.shippingAddress.pincode}
  </div>
  
  <table>
    <thead>
      <tr>
        <th>#</th>
        <th>Product</th>
        <th>Details</th>
        <th>Quantity</th>
        <th>Price</th>
        <th>Total</th>
      </tr>
    </thead>
    <tbody>
      ${order.products.map((product, index) => `
        <tr>
          <td>${index + 1}</td>
          <td>${product.name}</td>
          <td>Size: ${product.size}, Color: ${product.color}</td>
          <td>${product.quantity}</td>
          <td>₹${product.price}</td>
          <td>₹${product.price * product.quantity}</td>
        </tr>
      `).join('')}
    </tbody>
  </table>
  
  <div class="totals">
    <div>Subtotal: ₹${subtotal}</div>
    <div>Shipping: ₹${shipping}</div>
    <div class="grand-total">Total: ₹${total}</div>
  </div>
  
  <div class="footer">
    <p>Thank you for your purchase!</p>
    <p>TeeShop © 2025 - All rights reserved</p>
  </div>
  
  <script>
    // Auto print on load
    window.onload = function() {
      window.print();
    };
  </script>
</body>
</html>
  `
}

// Route handler function
async function handleRoute(request, { params }) {
  const { path = [] } = params
  const route = `/${path.join('/')}`
  const method = request.method

  try {
    const db = await connectToMongo()

    // Root endpoint
    if (route === '/' && method === 'GET') {
      return handleCORS(NextResponse.json({ message: 'E-Commerce API' }))
    }

    // GET /api/products - Get all products with filtering
    if (route === '/products' && method === 'GET') {
      const url = new URL(request.url)
      const category = url.searchParams.get('category')
      const minPrice = url.searchParams.get('minPrice')
      const maxPrice = url.searchParams.get('maxPrice')
      const size = url.searchParams.get('size')
      const color = url.searchParams.get('color')
      const sort = url.searchParams.get('sort')

      let query = {}
      
      if (category && category !== 'all') {
        query.category = category
      }
      if (minPrice || maxPrice) {
        query.price = {}
        if (minPrice) query.price.$gte = parseFloat(minPrice)
        if (maxPrice) query.price.$lte = parseFloat(maxPrice)
      }
      if (size) {
        query.sizes = { $in: [size] }
      }
      if (color) {
        query.colors = { $in: [color] }
      }

      let products = await db.collection('products').find(query).toArray()
      products = products.map(({ _id, ...rest }) => rest)

      // Sorting
      if (sort === 'price-asc') {
        products.sort((a, b) => a.price - b.price)
      } else if (sort === 'price-desc') {
        products.sort((a, b) => b.price - a.price)
      } else if (sort === 'newest') {
        products.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      } else if (sort === 'rating') {
        products.sort((a, b) => b.rating - a.rating)
      }

      return handleCORS(NextResponse.json(products))
    }

    // GET /api/products/:id - Get single product
    if (route.startsWith('/products/') && method === 'GET') {
      const productId = path[1]
      const product = await db.collection('products').findOne({ productId })
      
      if (!product) {
        return handleCORS(NextResponse.json({ error: 'Product not found' }, { status: 404 }))
      }

      const { _id, ...productData } = product
      return handleCORS(NextResponse.json(productData))
    }

    // POST /api/products - Create product (for seeding)
    if (route === '/products' && method === 'POST') {
      const body = await request.json()
      const product = {
        productId: uuidv4(),
        ...body,
        createdAt: new Date(),
      }

      await db.collection('products').insertOne(product)
      const { _id, ...productData } = product
      return handleCORS(NextResponse.json(productData))
    }

    // POST /api/orders - Create order
    if (route === '/orders' && method === 'POST') {
      const body = await request.json()
      
      // Validate required fields
      if (!body.customerName || !body.email || !body.phone || !body.products || !body.shippingAddress) {
        return handleCORS(NextResponse.json(
          { error: 'Missing required fields' },
          { status: 400 }
        ))
      }

      // Mock Payment Verification (In production, verify with Razorpay)
      const paymentVerified = body.paymentId ? true : false

      const order = {
        orderId: uuidv4(),
        customerName: body.customerName,
        email: body.email,
        phone: body.phone,
        products: body.products,
        totalAmount: body.totalAmount,
        paymentStatus: paymentVerified ? 'paid' : 'pending',
        paymentId: body.paymentId || 'MOCK_PAYMENT_' + uuidv4(),
        orderStatus: 'processing',
        shippingAddress: body.shippingAddress,
        trackingNumber: null,
        shipmentLabelURL: null,
        invoiceURL: null,
        createdAt: new Date(),
      }

      await db.collection('orders').insertOne(order)

      // Send order confirmation email (mock)
      await sendEmail(
        order.email,
        'Order Confirmation',
        `<h2>Thank you for your order!</h2>
         <p>Order ID: ${order.orderId}</p>
         <p>Total Amount: ₹${order.totalAmount}</p>
         <p>We'll send you tracking details once your order is shipped.</p>`
      )

      const { _id, ...orderData } = order
      return handleCORS(NextResponse.json(orderData))
    }

    // GET /api/orders - Get all orders
    if (route === '/orders' && method === 'GET') {
      const orders = await db.collection('orders')
        .find({})
        .sort({ createdAt: -1 })
        .toArray()

      const cleanedOrders = orders.map(({ _id, ...rest }) => rest)
      return handleCORS(NextResponse.json(cleanedOrders))
    }

    // GET /api/orders/:id - Get single order
    if (route.startsWith('/orders/') && method === 'GET') {
      const orderId = path[1]
      const order = await db.collection('orders').findOne({ orderId })
      
      if (!order) {
        return handleCORS(NextResponse.json({ error: 'Order not found' }, { status: 404 }))
      }

      const { _id, ...orderData } = order
      return handleCORS(NextResponse.json(orderData))
    }

    // PUT /api/orders/:id - Update order status
    if (route.startsWith('/orders/') && method === 'PUT') {
      const orderId = path[1]
      const body = await request.json()

      const updateData = {}
      if (body.orderStatus) updateData.orderStatus = body.orderStatus
      if (body.trackingNumber) updateData.trackingNumber = body.trackingNumber
      if (body.shipmentLabelURL) updateData.shipmentLabelURL = body.shipmentLabelURL

      await db.collection('orders').updateOne(
        { orderId },
        { $set: updateData }
      )

      const order = await db.collection('orders').findOne({ orderId })
      const { _id, ...orderData } = order
      return handleCORS(NextResponse.json(orderData))
    }

    // GET /api/invoice/:orderId - Generate and download invoice
    if (route.startsWith('/invoice/') && method === 'GET') {
      const orderId = path[1]
      const order = await db.collection('orders').findOne({ orderId })

      if (!order) {
        return handleCORS(NextResponse.json({ error: 'Order not found' }, { status: 404 }))
      }

      try {
        const pdfBuffer = await generateInvoicePDF(order)
        
        return new NextResponse(pdfBuffer, {
          status: 200,
          headers: {
            'Content-Type': 'application/pdf',
            'Content-Disposition': `attachment; filename="invoice-${orderId}.pdf"`,
            'Access-Control-Allow-Origin': process.env.CORS_ORIGINS || '*',
          },
        })
      } catch (error) {
        console.error('PDF generation error:', error)
        return handleCORS(NextResponse.json(
          { error: 'Failed to generate invoice' },
          { status: 500 }
        ))
      }
    }

    // POST /api/shipment/create - Create mock shipment
    if (route === '/shipment/create' && method === 'POST') {
      const body = await request.json()
      
      // Mock Delhivery shipment creation
      const mockTracking = {
        trackingNumber: 'MOCK' + Date.now(),
        courierName: 'Mock Courier',
        status: 'in_transit',
        estimatedDelivery: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
        currentLocation: 'Warehouse',
        shipmentLabelURL: '/api/shipment/label/' + body.orderId,
      }

      // Update order with tracking info
      if (body.orderId) {
        await db.collection('orders').updateOne(
          { orderId: body.orderId },
          { 
            $set: { 
              trackingNumber: mockTracking.trackingNumber,
              shipmentLabelURL: mockTracking.shipmentLabelURL,
              orderStatus: 'shipped'
            } 
          }
        )
      }

      return handleCORS(NextResponse.json(mockTracking))
    }

    // GET /api/shipment/track/:trackingId - Track shipment
    if (route.startsWith('/shipment/track/') && method === 'GET') {
      const trackingId = path[2]
      
      // Mock tracking data
      const mockTrackingData = {
        trackingNumber: trackingId,
        status: 'in_transit',
        estimatedDelivery: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
        currentLocation: {
          lat: 28.6139,
          lng: 77.2090,
          address: 'Delhi Distribution Center',
        },
        warehouseLocation: {
          lat: 28.7041,
          lng: 77.1025,
          address: 'Main Warehouse, Delhi',
        },
        deliveryLocation: {
          lat: 28.5355,
          lng: 77.3910,
          address: 'Customer Address, Noida',
        },
        timeline: [
          {
            status: 'Order Placed',
            timestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
            location: 'Online',
          },
          {
            status: 'Order Shipped',
            timestamp: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
            location: 'Main Warehouse, Delhi',
          },
          {
            status: 'In Transit',
            timestamp: new Date().toISOString(),
            location: 'Delhi Distribution Center',
          },
        ],
      }

      return handleCORS(NextResponse.json(mockTrackingData))
    }

    // POST /api/seed-products - Seed initial products
    if (route === '/seed-products' && method === 'POST') {
      const products = [
        {
          productId: uuidv4(),
          name: 'Classic Yellow Custom Tee',
          description: 'Premium cotton t-shirt with custom embroidery options. Perfect for personalization.',
          images: ['https://images.unsplash.com/photo-1628068311627-0f5abce65050'],
          price: 599,
          category: 'custom',
          sizes: ['S', 'M', 'L', 'XL', 'XXL'],
          colors: ['Yellow', 'White', 'Black', 'Blue'],
          stock: 100,
          rating: 4.5,
          createdAt: new Date(),
        },
        {
          productId: uuidv4(),
          name: 'Graphic Art Print Tee',
          description: 'Vibrant graphic design t-shirt with colorful artwork. Stand out with style.',
          images: ['https://images.unsplash.com/photo-1732414601271-0b63b575a795'],
          price: 699,
          category: 'graphic',
          sizes: ['S', 'M', 'L', 'XL'],
          colors: ['White', 'Black', 'Navy'],
          stock: 80,
          rating: 4.7,
          createdAt: new Date(),
        },
        {
          productId: uuidv4(),
          name: 'Embroidered White Tee',
          description: 'Elegant white t-shirt with premium embroidered details. Minimal yet stylish.',
          images: ['https://images.unsplash.com/photo-1628068431732-b8d752c52523'],
          price: 549,
          category: 'plain',
          sizes: ['S', 'M', 'L', 'XL', 'XXL'],
          colors: ['White', 'Black', 'Grey'],
          stock: 120,
          rating: 4.3,
          createdAt: new Date(),
        },
        {
          productId: uuidv4(),
          name: 'Black Graphic Statement Tee',
          description: 'Bold black t-shirt with eye-catching graphic print. Make a statement.',
          images: ['https://images.unsplash.com/photo-1636458939465-9209848a5688'],
          price: 649,
          category: 'graphic',
          sizes: ['S', 'M', 'L', 'XL'],
          colors: ['Black', 'Navy', 'Charcoal'],
          stock: 90,
          rating: 4.6,
          createdAt: new Date(),
        },
        {
          productId: uuidv4(),
          name: 'Urban Style Print Tee',
          description: 'Trendy urban design t-shirt for the modern fashionista. Comfortable and chic.',
          images: ['https://images.unsplash.com/photo-1503342250614-ca440786f637'],
          price: 679,
          category: 'graphic',
          sizes: ['XS', 'S', 'M', 'L', 'XL'],
          colors: ['Black', 'White', 'Red'],
          stock: 110,
          rating: 4.8,
          createdAt: new Date(),
        },
        {
          productId: uuidv4(),
          name: 'Plain White Essential Tee',
          description: 'Essential white cotton t-shirt. A wardrobe staple for everyone.',
          images: ['https://images.unsplash.com/photo-1628068431732-b8d752c52523'],
          price: 399,
          category: 'plain',
          sizes: ['S', 'M', 'L', 'XL', 'XXL'],
          colors: ['White', 'Black', 'Grey', 'Navy'],
          stock: 200,
          rating: 4.4,
          createdAt: new Date(),
        },
      ]

      await db.collection('products').deleteMany({})
      await db.collection('products').insertMany(products)

      return handleCORS(NextResponse.json({ 
        message: 'Products seeded successfully',
        count: products.length 
      }))
    }

    // Route not found
    return handleCORS(NextResponse.json(
      { error: `Route ${route} not found` },
      { status: 404 }
    ))

  } catch (error) {
    console.error('API Error:', error)
    return handleCORS(NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    ))
  }
}

// Export all HTTP methods
export const GET = handleRoute
export const POST = handleRoute
export const PUT = handleRoute
export const DELETE = handleRoute
export const PATCH = handleRoute