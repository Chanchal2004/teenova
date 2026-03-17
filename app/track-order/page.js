'use client'

import { useState, useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { MapPin, Package, Truck, CheckCircle, Clock } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'

function TrackOrderContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const trackingNumber = searchParams.get('trackingNumber')
  
  const [trackingData, setTrackingData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (trackingNumber) {
      fetchTrackingData()
    }
  }, [trackingNumber])

  const fetchTrackingData = async () => {
    try {
      const response = await fetch(`/api/shipment/track/${trackingNumber}`)
      if (response.ok) {
        const data = await response.json()
        setTrackingData(data)
      }
    } catch (error) {
      console.error('Error fetching tracking data:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className=\"min-h-screen flex items-center justify-center\">
        <p className=\"text-lg\">Loading tracking information...</p>
      </div>
    )
  }

  if (!trackingData) {
    return (
      <div className=\"min-h-screen flex items-center justify-center\">
        <div className=\"text-center\">
          <p className=\"text-lg mb-4\">Tracking information not found</p>
          <Button onClick={() => router.push('/')}>Go Home</Button>
        </div>
      </div>
    )
  }

  const getStatusIcon = (status) => {
    switch (status.toLowerCase()) {
      case 'order placed':
        return <Package className=\"h-5 w-5\" />
      case 'order shipped':
        return <Truck className=\"h-5 w-5\" />
      case 'in transit':
        return <MapPin className=\"h-5 w-5\" />
      case 'delivered':
        return <CheckCircle className=\"h-5 w-5\" />
      default:
        return <Clock className=\"h-5 w-5\" />
    }
  }

  return (
    <div className=\"min-h-screen bg-background py-12\">
      <div className=\"container mx-auto px-4 max-w-4xl\">
        {/* Header */}
        <div className=\"mb-8\">
          <h1 className=\"text-3xl font-bold mb-2\">Track Your Order</h1>
          <p className=\"text-muted-foreground\">
            Tracking Number: <span className=\"font-mono font-semibold\">{trackingNumber}</span>
          </p>
        </div>

        {/* Status Overview */}
        <Card className=\"mb-6\">
          <CardHeader>
            <CardTitle>Shipment Status</CardTitle>
          </CardHeader>
          <CardContent>
            <div className=\"grid md:grid-cols-3 gap-4\">
              <div>
                <p className=\"text-sm text-muted-foreground\">Status</p>
                <Badge variant=\"default\" className=\"mt-1\">
                  {trackingData.status}
                </Badge>
              </div>
              <div>
                <p className=\"text-sm text-muted-foreground\">Current Location</p>
                <p className=\"font-medium\">{trackingData.currentLocation.address}</p>
              </div>
              <div>
                <p className=\"text-sm text-muted-foreground\">Estimated Delivery</p>
                <p className=\"font-medium\">
                  {new Date(trackingData.estimatedDelivery).toLocaleDateString('en-US', {
                    weekday: 'short',
                    month: 'short',
                    day: 'numeric',
                  })}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Map Placeholder */}
        <Card className=\"mb-6\">
          <CardHeader>
            <CardTitle className=\"flex items-center\">
              <MapPin className=\"h-5 w-5 mr-2\" />
              Delivery Route
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className=\"bg-muted rounded-lg h-64 flex items-center justify-center\">
              <div className=\"text-center\">
                <MapPin className=\"h-12 w-12 mx-auto mb-4 text-muted-foreground\" />
                <p className=\"text-muted-foreground\">
                  Google Maps integration placeholder
                </p>
                <p className=\"text-sm text-muted-foreground mt-2\">
                  Route: {trackingData.warehouseLocation.address} → {trackingData.deliveryLocation.address}
                </p>
              </div>
            </div>
            <div className=\"mt-4 grid grid-cols-3 gap-4 text-sm\">
              <div className=\"text-center\">
                <p className=\"text-muted-foreground\">From</p>
                <p className=\"font-medium\">{trackingData.warehouseLocation.address}</p>
              </div>
              <div className=\"text-center\">
                <p className=\"text-muted-foreground\">Current</p>
                <p className=\"font-medium\">{trackingData.currentLocation.address}</p>
              </div>
              <div className=\"text-center\">
                <p className=\"text-muted-foreground\">To</p>
                <p className=\"font-medium\">{trackingData.deliveryLocation.address}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Timeline */}
        <Card className=\"mb-6\">
          <CardHeader>
            <CardTitle>Shipment Timeline</CardTitle>
          </CardHeader>
          <CardContent>
            <div className=\"relative\">
              {trackingData.timeline.map((event, index) => (
                <div key={index} className=\"flex mb-6 last:mb-0\">
                  <div className=\"flex flex-col items-center mr-4\">
                    <div className=\"flex items-center justify-center w-10 h-10 bg-primary text-primary-foreground rounded-full\">
                      {getStatusIcon(event.status)}
                    </div>
                    {index < trackingData.timeline.length - 1 && (
                      <div className=\"w-0.5 h-full bg-muted mt-2 flex-1\" />
                    )}
                  </div>
                  <div className=\"flex-1 pb-6\">
                    <h4 className=\"font-semibold\">{event.status}</h4>
                    <p className=\"text-sm text-muted-foreground\">{event.location}</p>
                    <p className=\"text-xs text-muted-foreground mt-1\">
                      {new Date(event.timestamp).toLocaleString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Actions */}
        <div className=\"flex justify-center\">
          <Button variant=\"outline\" onClick={() => router.push('/')}>
            Continue Shopping
          </Button>
        </div>
      </div>
    </div>
  )
}

export default function TrackOrder() {
  return (
    <Suspense fallback={<div className=\"min-h-screen flex items-center justify-center\">Loading...</div>}>
      <TrackOrderContent />
    </Suspense>
  )
}
