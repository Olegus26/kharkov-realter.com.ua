import { useState, useEffect, useCallback } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Navbar from './Navbar'
import Footer from './Footer'
import MobileBottomNav from './MobileBottomNav'
import { useIsCatalogMapActive } from '@/lib/catalogViewStore'

const SiteLayout = () => {
  const location = useLocation()
  const isCatalogMapActive = useIsCatalogMapActive()
  const isMapView = isCatalogMapActive || location.search.includes('viewMode=map')
  const isPropertyPage = location.pathname.startsWith('/obekti/') || location.pathname.startsWith('/property/')
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)

  const handleToggleMobileMenu = useCallback(() => {
    setIsMobileMenuOpen((prev) => !prev)
  }, [])

  const handleCloseMobileMenu = useCallback(() => {
    setIsMobileMenuOpen(false)
  }, [])

  useEffect(() => {
    setIsMobileMenuOpen(false)
  }, [location.pathname, location.search])

  return (
    <div className="min-h-[100dvh] bg-background text-foreground flex flex-col relative overflow-x-clip">
      <Navbar
        isMobileMenuOpen={isMobileMenuOpen}
        onToggleMobileMenu={handleToggleMobileMenu}
        onCloseMobileMenu={handleCloseMobileMenu}
        showMobileHamburger={isPropertyPage}
      />
      <div className="h-11 md:h-9 shrink-0 bg-gradient-to-r from-[#16325B] to-[#1F4478]" aria-hidden="true" />
      <main className="flex-grow relative z-10 min-h-[calc(100dvh-2.75rem)] md:min-h-[calc(100dvh-2.25rem)]">
        <Outlet />
      </main>
      {!isMapView && <Footer />}
      <MobileBottomNav
        hidden={isPropertyPage}
        isMapView={isMapView}
        isMenuOpen={isMobileMenuOpen}
        onToggleMenu={handleToggleMobileMenu}
        onCloseMenu={handleCloseMobileMenu}
      />
    </div>
  )
}
export default SiteLayout
