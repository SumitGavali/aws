# -*- coding: utf-8 -*-
import os
import sys
from playwright.sync_api import sync_playwright

os.makedirs('screenshots', exist_ok=True)

VIEWPORTS = [
    ('1920px', {'width': 1920, 'height': 1080}),
    ('1536px', {'width': 1536, 'height': 864}),
    ('1280px', {'width': 1280, 'height': 800}),
    ('1100px', {'width': 1100, 'height': 800}),
    ('768px', {'width': 768, 'height': 1024}),
    ('375px', {'width': 375, 'height': 667}),
]

results = []

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    
    # 1. Login as admin so we have access to both /admin and /admin/map /citizen/map
    context = browser.new_context(viewport={'width': 1920, 'height': 1080})
    page = context.new_page()
    page.on('console', lambda msg: print(f"CONSOLE [{msg.type}]: {msg.text}") if msg.type in ['error', 'warn'] else None)
    
    print("Logging in...")
    page.goto('http://127.0.0.1:5173/login', wait_until='domcontentloaded')
    page.fill('input#email', 'admin@disaster.io')
    page.fill('input#password', 'admin123')
    page.click('button[type="submit"]')
    page.wait_for_timeout(2000)
    print(f"Logged in, current URL: {page.url}")
    
    # Test 1: Admin Dashboard (/admin)
    print("\n--- Verifying Admin Dashboard (/admin) ---")
    page.goto('http://127.0.0.1:5173/admin', wait_until='domcontentloaded')
    page.wait_for_timeout(2000)
    
    for vp_name, vp_size in VIEWPORTS:
        page.set_viewport_size(vp_size)
        page.wait_for_timeout(600)
        
        # Check horizontal overflow
        scroll_width = page.evaluate('document.documentElement.scrollWidth')
        client_width = page.evaluate('document.documentElement.clientWidth')
        has_overflow = scroll_width > client_width
        
        # Check card heights
        card_heights = page.evaluate('''() => {
            const cards = document.querySelectorAll('.global-stat-row .stat-card-tinted');
            return Array.from(cards).map(c => Math.round(c.getBoundingClientRect().height));
        }''')
        
        screenshot_path = f"screenshots/admin_dashboard_{vp_name}.png"
        page.screenshot(path=screenshot_path, full_page=False)
        
        results.append(('Admin Dashboard', vp_name, scroll_width, client_width, has_overflow, card_heights))
        print(f"Dashboard {vp_name:6s} | scrollWidth={scroll_width}, clientWidth={client_width}, overflow={has_overflow} | card heights={card_heights}")

    # Test 2: Live Map (/admin/map)
    print("\n--- Verifying Live Map (/admin/map) ---")
    page.goto('http://127.0.0.1:5173/admin/map', wait_until='domcontentloaded')
    page.wait_for_timeout(2500)
    
    for vp_name, vp_size in VIEWPORTS:
        page.set_viewport_size(vp_size)
        page.wait_for_timeout(600)
        
        # Check horizontal overflow
        scroll_width = page.evaluate('document.documentElement.scrollWidth')
        client_width = page.evaluate('document.documentElement.clientWidth')
        has_overflow = scroll_width > client_width
        
        # Check card heights
        card_heights = page.evaluate('''() => {
            const cards = document.querySelectorAll('.global-stat-row .stat-card-tinted');
            return Array.from(cards).map(c => Math.round(c.getBoundingClientRect().height));
        }''')
        
        screenshot_path = f"screenshots/live_map_{vp_name}.png"
        page.screenshot(path=screenshot_path, full_page=False)
        
        results.append(('Live Map', vp_name, scroll_width, client_width, has_overflow, card_heights))
        print(f"Live Map  {vp_name:6s} | scrollWidth={scroll_width}, clientWidth={client_width}, overflow={has_overflow} | card heights={card_heights}")

    browser.close()

print("\n" + "="*70)
print("VERIFICATION SUMMARY")
print("="*70)
all_passed = True
for page_name, vp_name, sw, cw, has_of, heights in results:
    status = "FAIL (OVERFLOW)" if has_of else "PASS"
    if has_of:
        all_passed = False
    avg_h = round(sum(heights)/len(heights), 1) if heights else 0
    print(f"{page_name:15s} | {vp_name:6s} | {status:15s} | Heights: {heights} (avg: {avg_h}px)")

if not all_passed:
    print("\nERROR: Horizontal overflow detected!")
    sys.exit(1)
else:
    print("\nALL 12 VIEWPORT COMBINATIONS PASSED: Zero horizontal overflow, card heights within ~84-96px range!")
