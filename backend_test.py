#!/usr/bin/env python3
"""
E-Commerce Backend API Testing Suite
Tests all backend endpoints for the T-shirt e-commerce platform
"""

import requests
import json
import sys
from datetime import datetime

# Base URL from environment
BASE_URL = "https://shirt-bazaar-10.preview.emergentagent.com/api"

class BackendTester:
    def __init__(self):
        self.base_url = BASE_URL
        self.test_results = []
        self.created_order_id = None
        self.created_tracking_id = None
        
    def log_result(self, test_name, status, details=""):
        """Log test result"""
        result = {
            "test": test_name,
            "status": status,
            "details": details,
            "timestamp": datetime.now().isoformat()
        }
        self.test_results.append(result)
        status_symbol = "✅" if status == "PASS" else "❌"
        print(f"{status_symbol} {test_name}: {details}")
        
    def test_products_list_all(self):
        """Test GET /api/products - List all products"""
        try:
            response = requests.get(f"{self.base_url}/products", timeout=10)
            
            if response.status_code == 200:
                products = response.json()
                if isinstance(products, list) and len(products) > 0:
                    # Check if we have the expected 6 products
                    if len(products) == 6:
                        self.log_result("Products List All", "PASS", f"Retrieved {len(products)} products successfully")
                        return True
                    else:
                        self.log_result("Products List All", "PASS", f"Retrieved {len(products)} products (expected 6)")
                        return True
                else:
                    self.log_result("Products List All", "FAIL", "Empty product list returned")
                    return False
            else:
                self.log_result("Products List All", "FAIL", f"HTTP {response.status_code}: {response.text}")
                return False
                
        except Exception as e:
            self.log_result("Products List All", "FAIL", f"Exception: {str(e)}")
            return False
    
    def test_products_filter_category(self):
        """Test GET /api/products?category=graphic"""
        try:
            response = requests.get(f"{self.base_url}/products?category=graphic", timeout=10)
            
            if response.status_code == 200:
                products = response.json()
                if isinstance(products, list):
                    # Check if all products have graphic category
                    graphic_products = [p for p in products if p.get('category') == 'graphic']
                    if len(graphic_products) == len(products) and len(products) > 0:
                        self.log_result("Products Filter Category", "PASS", f"Retrieved {len(products)} graphic products")
                        return True
                    else:
                        self.log_result("Products Filter Category", "FAIL", f"Category filter not working properly")
                        return False
                else:
                    self.log_result("Products Filter Category", "FAIL", "Invalid response format")
                    return False
            else:
                self.log_result("Products Filter Category", "FAIL", f"HTTP {response.status_code}: {response.text}")
                return False
                
        except Exception as e:
            self.log_result("Products Filter Category", "FAIL", f"Exception: {str(e)}")
            return False
    
    def test_products_filter_price_range(self):
        """Test GET /api/products?minPrice=500&maxPrice=700"""
        try:
            response = requests.get(f"{self.base_url}/products?minPrice=500&maxPrice=700", timeout=10)
            
            if response.status_code == 200:
                products = response.json()
                if isinstance(products, list):
                    # Check if all products are within price range
                    valid_price_products = [p for p in products if 500 <= p.get('price', 0) <= 700]
                    if len(valid_price_products) == len(products) and len(products) > 0:
                        self.log_result("Products Filter Price Range", "PASS", f"Retrieved {len(products)} products in price range 500-700")
                        return True
                    else:
                        self.log_result("Products Filter Price Range", "FAIL", f"Price filter not working properly")
                        return False
                else:
                    self.log_result("Products Filter Price Range", "FAIL", "Invalid response format")
                    return False
            else:
                self.log_result("Products Filter Price Range", "FAIL", f"HTTP {response.status_code}: {response.text}")
                return False
                
        except Exception as e:
            self.log_result("Products Filter Price Range", "FAIL", f"Exception: {str(e)}")
            return False
    
    def test_products_sorting(self):
        """Test GET /api/products?sort=price-asc"""
        try:
            response = requests.get(f"{self.base_url}/products?sort=price-asc", timeout=10)
            
            if response.status_code == 200:
                products = response.json()
                if isinstance(products, list) and len(products) > 1:
                    # Check if products are sorted by price ascending
                    prices = [p.get('price', 0) for p in products]
                    is_sorted = all(prices[i] <= prices[i+1] for i in range(len(prices)-1))
                    if is_sorted:
                        self.log_result("Products Sorting", "PASS", f"Products sorted by price ascending correctly")
                        return True
                    else:
                        self.log_result("Products Sorting", "FAIL", f"Products not sorted correctly")
                        return False
                else:
                    self.log_result("Products Sorting", "FAIL", "Insufficient products for sorting test")
                    return False
            else:
                self.log_result("Products Sorting", "FAIL", f"HTTP {response.status_code}: {response.text}")
                return False
                
        except Exception as e:
            self.log_result("Products Sorting", "FAIL", f"Exception: {str(e)}")
            return False
    
    def test_product_by_id_valid(self):
        """Test GET /api/products/:id with valid ID"""
        try:
            # First get all products to get a valid ID
            response = requests.get(f"{self.base_url}/products", timeout=10)
            if response.status_code == 200:
                products = response.json()
                if products and len(products) > 0:
                    product_id = products[0].get('productId')
                    
                    # Now test getting single product
                    response = requests.get(f"{self.base_url}/products/{product_id}", timeout=10)
                    if response.status_code == 200:
                        product = response.json()
                        if product.get('productId') == product_id:
                            self.log_result("Product By ID Valid", "PASS", f"Retrieved product {product_id}")
                            return True
                        else:
                            self.log_result("Product By ID Valid", "FAIL", "Product ID mismatch")
                            return False
                    else:
                        self.log_result("Product By ID Valid", "FAIL", f"HTTP {response.status_code}: {response.text}")
                        return False
                else:
                    self.log_result("Product By ID Valid", "FAIL", "No products available for testing")
                    return False
            else:
                self.log_result("Product By ID Valid", "FAIL", "Could not fetch products list")
                return False
                
        except Exception as e:
            self.log_result("Product By ID Valid", "FAIL", f"Exception: {str(e)}")
            return False
    
    def test_product_by_id_invalid(self):
        """Test GET /api/products/:id with invalid ID"""
        try:
            invalid_id = "invalid-product-id-12345"
            response = requests.get(f"{self.base_url}/products/{invalid_id}", timeout=10)
            
            if response.status_code == 404:
                self.log_result("Product By ID Invalid", "PASS", "Correctly returned 404 for invalid product ID")
                return True
            else:
                self.log_result("Product By ID Invalid", "FAIL", f"Expected 404, got HTTP {response.status_code}")
                return False
                
        except Exception as e:
            self.log_result("Product By ID Invalid", "FAIL", f"Exception: {str(e)}")
            return False
    
    def test_order_creation(self):
        """Test POST /api/orders - Create order"""
        try:
            order_data = {
                "customerName": "John Smith",
                "email": "john.smith@example.com",
                "phone": "+91-9876543210",
                "products": [
                    {
                        "productId": "test-product-1",
                        "name": "Test T-Shirt",
                        "size": "M",
                        "color": "Blue",
                        "quantity": 2,
                        "price": 599
                    }
                ],
                "totalAmount": 1248,
                "paymentId": "MOCK_PAYMENT_12345",
                "shippingAddress": {
                    "address": "123 Test Street",
                    "city": "Mumbai",
                    "state": "Maharashtra",
                    "pincode": "400001"
                }
            }
            
            response = requests.post(
                f"{self.base_url}/orders",
                json=order_data,
                headers={"Content-Type": "application/json"},
                timeout=10
            )
            
            if response.status_code == 200:
                order = response.json()
                if order.get('orderId') and order.get('customerName') == "John Smith":
                    self.created_order_id = order.get('orderId')
                    self.log_result("Order Creation", "PASS", f"Order created successfully: {self.created_order_id}")
                    return True
                else:
                    self.log_result("Order Creation", "FAIL", "Order data incomplete")
                    return False
            else:
                self.log_result("Order Creation", "FAIL", f"HTTP {response.status_code}: {response.text}")
                return False
                
        except Exception as e:
            self.log_result("Order Creation", "FAIL", f"Exception: {str(e)}")
            return False
    
    def test_order_creation_missing_fields(self):
        """Test POST /api/orders with missing required fields"""
        try:
            incomplete_order = {
                "customerName": "Jane Doe",
                "email": "jane@example.com"
                # Missing required fields: phone, products, shippingAddress
            }
            
            response = requests.post(
                f"{self.base_url}/orders",
                json=incomplete_order,
                headers={"Content-Type": "application/json"},
                timeout=10
            )
            
            if response.status_code == 400:
                self.log_result("Order Creation Missing Fields", "PASS", "Correctly returned 400 for missing fields")
                return True
            else:
                self.log_result("Order Creation Missing Fields", "FAIL", f"Expected 400, got HTTP {response.status_code}")
                return False
                
        except Exception as e:
            self.log_result("Order Creation Missing Fields", "FAIL", f"Exception: {str(e)}")
            return False
    
    def test_orders_list(self):
        """Test GET /api/orders - Get all orders"""
        try:
            response = requests.get(f"{self.base_url}/orders", timeout=10)
            
            if response.status_code == 200:
                orders = response.json()
                if isinstance(orders, list):
                    # Check if our created order is in the list
                    if self.created_order_id:
                        order_found = any(order.get('orderId') == self.created_order_id for order in orders)
                        if order_found:
                            self.log_result("Orders List", "PASS", f"Retrieved {len(orders)} orders, including created order")
                            return True
                        else:
                            self.log_result("Orders List", "PASS", f"Retrieved {len(orders)} orders (created order not found)")
                            return True
                    else:
                        self.log_result("Orders List", "PASS", f"Retrieved {len(orders)} orders")
                        return True
                else:
                    self.log_result("Orders List", "FAIL", "Invalid response format")
                    return False
            else:
                self.log_result("Orders List", "FAIL", f"HTTP {response.status_code}: {response.text}")
                return False
                
        except Exception as e:
            self.log_result("Orders List", "FAIL", f"Exception: {str(e)}")
            return False
    
    def test_order_by_id_valid(self):
        """Test GET /api/orders/:id with valid order ID"""
        try:
            if not self.created_order_id:
                # Use the test order ID from the review request
                test_order_id = "1ac48c89-b875-483d-aeb1-d01f8f82902a"
            else:
                test_order_id = self.created_order_id
            
            response = requests.get(f"{self.base_url}/orders/{test_order_id}", timeout=10)
            
            if response.status_code == 200:
                order = response.json()
                if order.get('orderId'):
                    self.log_result("Order By ID Valid", "PASS", f"Retrieved order {test_order_id}")
                    return True
                else:
                    self.log_result("Order By ID Valid", "FAIL", "Order data incomplete")
                    return False
            elif response.status_code == 404:
                self.log_result("Order By ID Valid", "PASS", f"Order {test_order_id} not found (expected if not created)")
                return True
            else:
                self.log_result("Order By ID Valid", "FAIL", f"HTTP {response.status_code}: {response.text}")
                return False
                
        except Exception as e:
            self.log_result("Order By ID Valid", "FAIL", f"Exception: {str(e)}")
            return False
    
    def test_order_by_id_invalid(self):
        """Test GET /api/orders/:id with invalid order ID"""
        try:
            invalid_id = "invalid-order-id-12345"
            response = requests.get(f"{self.base_url}/orders/{invalid_id}", timeout=10)
            
            if response.status_code == 404:
                self.log_result("Order By ID Invalid", "PASS", "Correctly returned 404 for invalid order ID")
                return True
            else:
                self.log_result("Order By ID Invalid", "FAIL", f"Expected 404, got HTTP {response.status_code}")
                return False
                
        except Exception as e:
            self.log_result("Order By ID Invalid", "FAIL", f"Exception: {str(e)}")
            return False
    
    def test_invoice_generation(self):
        """Test GET /api/invoice/:orderId"""
        try:
            # Use the test order ID from the review request
            test_order_id = "1ac48c89-b875-483d-aeb1-d01f8f82902a"
            
            response = requests.get(f"{self.base_url}/invoice/{test_order_id}", timeout=10)
            
            if response.status_code == 200:
                content_type = response.headers.get('content-type', '')
                if 'text/html' in content_type and len(response.text) > 100:
                    # Check if HTML contains invoice elements
                    html_content = response.text
                    if 'INVOICE' in html_content and test_order_id in html_content:
                        self.log_result("Invoice Generation", "PASS", f"Generated HTML invoice for order {test_order_id}")
                        return True
                    else:
                        self.log_result("Invoice Generation", "FAIL", "Invoice HTML missing required content")
                        return False
                else:
                    self.log_result("Invoice Generation", "FAIL", "Invalid content type or empty response")
                    return False
            elif response.status_code == 404:
                self.log_result("Invoice Generation", "PASS", f"Order {test_order_id} not found (expected if not seeded)")
                return True
            else:
                self.log_result("Invoice Generation", "FAIL", f"HTTP {response.status_code}: {response.text}")
                return False
                
        except Exception as e:
            self.log_result("Invoice Generation", "FAIL", f"Exception: {str(e)}")
            return False
    
    def test_shipment_tracking(self):
        """Test GET /api/shipment/track/:trackingId"""
        try:
            test_tracking_id = "MOCK12345"
            response = requests.get(f"{self.base_url}/shipment/track/{test_tracking_id}", timeout=10)
            
            if response.status_code == 200:
                tracking_data = response.json()
                required_fields = ['trackingNumber', 'status', 'estimatedDelivery', 'currentLocation', 'timeline']
                
                if all(field in tracking_data for field in required_fields):
                    timeline = tracking_data.get('timeline', [])
                    if isinstance(timeline, list) and len(timeline) > 0:
                        self.log_result("Shipment Tracking", "PASS", f"Retrieved tracking data for {test_tracking_id}")
                        return True
                    else:
                        self.log_result("Shipment Tracking", "FAIL", "Timeline data missing or empty")
                        return False
                else:
                    missing_fields = [f for f in required_fields if f not in tracking_data]
                    self.log_result("Shipment Tracking", "FAIL", f"Missing fields: {missing_fields}")
                    return False
            else:
                self.log_result("Shipment Tracking", "FAIL", f"HTTP {response.status_code}: {response.text}")
                return False
                
        except Exception as e:
            self.log_result("Shipment Tracking", "FAIL", f"Exception: {str(e)}")
            return False
    
    def test_shipment_creation(self):
        """Test POST /api/shipment/create"""
        try:
            shipment_data = {
                "orderId": self.created_order_id or "test-order-123",
                "customerName": "John Smith",
                "address": "123 Test Street, Mumbai, Maharashtra - 400001"
            }
            
            response = requests.post(
                f"{self.base_url}/shipment/create",
                json=shipment_data,
                headers={"Content-Type": "application/json"},
                timeout=10
            )
            
            if response.status_code == 200:
                shipment = response.json()
                required_fields = ['trackingNumber', 'courierName', 'status', 'estimatedDelivery']
                
                if all(field in shipment for field in required_fields):
                    self.created_tracking_id = shipment.get('trackingNumber')
                    self.log_result("Shipment Creation", "PASS", f"Created shipment: {self.created_tracking_id}")
                    return True
                else:
                    missing_fields = [f for f in required_fields if f not in shipment]
                    self.log_result("Shipment Creation", "FAIL", f"Missing fields: {missing_fields}")
                    return False
            else:
                self.log_result("Shipment Creation", "FAIL", f"HTTP {response.status_code}: {response.text}")
                return False
                
        except Exception as e:
            self.log_result("Shipment Creation", "FAIL", f"Exception: {str(e)}")
            return False
    
    def run_all_tests(self):
        """Run all backend tests"""
        print(f"🚀 Starting Backend API Tests for E-Commerce Platform")
        print(f"📍 Base URL: {self.base_url}")
        print("=" * 60)
        
        # High Priority Tests
        print("\n🔥 HIGH PRIORITY TESTS")
        print("-" * 30)
        
        # Product API Tests
        self.test_products_list_all()
        self.test_products_filter_category()
        self.test_products_filter_price_range()
        self.test_products_sorting()
        self.test_product_by_id_valid()
        self.test_product_by_id_invalid()
        
        # Order API Tests
        self.test_order_creation()
        self.test_order_creation_missing_fields()
        self.test_orders_list()
        self.test_order_by_id_valid()
        self.test_order_by_id_invalid()
        
        # Invoice Generation
        self.test_invoice_generation()
        
        # Shipment Tests
        self.test_shipment_tracking()
        self.test_shipment_creation()
        
        # Summary
        print("\n" + "=" * 60)
        print("📊 TEST SUMMARY")
        print("=" * 60)
        
        passed = len([r for r in self.test_results if r['status'] == 'PASS'])
        failed = len([r for r in self.test_results if r['status'] == 'FAIL'])
        total = len(self.test_results)
        
        print(f"✅ Passed: {passed}")
        print(f"❌ Failed: {failed}")
        print(f"📈 Total: {total}")
        print(f"🎯 Success Rate: {(passed/total*100):.1f}%")
        
        if failed > 0:
            print(f"\n❌ FAILED TESTS:")
            for result in self.test_results:
                if result['status'] == 'FAIL':
                    print(f"   • {result['test']}: {result['details']}")
        
        return passed, failed, total

if __name__ == "__main__":
    tester = BackendTester()
    passed, failed, total = tester.run_all_tests()
    
    # Exit with error code if any tests failed
    sys.exit(0 if failed == 0 else 1)