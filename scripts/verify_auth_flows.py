# -*- coding: utf-8 -*-
"""
Verification script for ResQCloud authentication flows.
Tests:
1. Fresh context with no token navigating to / or /admin redirects to /login.
2. Invalid token in sessionStorage navigating to / clears token and redirects to /login.
3. Citizen login lands on /citizen, and navigating to /admin redirects away to /citizen.
4. Admin login lands on /admin; sign out clears session and returns to /login.
5. A fresh incognito context does not inherit previous admin session and starts at /login.
"""

import sys
from playwright.sync_api import sync_playwright

def run_tests():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        
        # ── Test 1: No token goes to /login ───────────────────────────────
        print("\n--- TEST 1: No token redirects to /login ---")
        ctx1 = browser.new_context()
        page1 = ctx1.new_page()
        
        # Test 1a: / -> /login
        page1.goto("http://127.0.0.1:5173/", wait_until="domcontentloaded")
        page1.wait_for_timeout(1000)
        print(f"Navigating to '/' -> landed on: {page1.url}")
        assert "/login" in page1.url, f"Expected /login, got {page1.url}"
        
        # Test 1b: /admin -> /login
        page1.goto("http://127.0.0.1:5173/admin", wait_until="domcontentloaded")
        page1.wait_for_timeout(1000)
        print(f"Navigating to '/admin' without token -> landed on: {page1.url}")
        assert "/login" in page1.url, f"Expected /login, got {page1.url}"
        
        # Test 1c: /citizen -> /login
        page1.goto("http://127.0.0.1:5173/citizen", wait_until="domcontentloaded")
        page1.wait_for_timeout(1000)
        print(f"Navigating to '/citizen' without token -> landed on: {page1.url}")
        assert "/login" in page1.url, f"Expected /login, got {page1.url}"
        ctx1.close()
        print("PASS: Test 1 (Unauthenticated redirect to /login)")
        
        # ── Test 2: Invalid token goes to /login ─────────────────────────
        print("\n--- TEST 2: Invalid token redirects to /login and clears storage ---")
        ctx2 = browser.new_context()
        page2 = ctx2.new_page()
        
        # Visit login first to set origin storage
        page2.goto("http://127.0.0.1:5173/login", wait_until="domcontentloaded")
        page2.evaluate("() => sessionStorage.setItem('token', 'bogus.invalid.jwt.token')")
        
        # Navigate to /
        page2.goto("http://127.0.0.1:5173/", wait_until="domcontentloaded")
        page2.wait_for_timeout(1500)
        print(f"Navigating to '/' with invalid token -> landed on: {page2.url}")
        assert "/login" in page2.url, f"Expected /login, got {page2.url}"
        
        token_after = page2.evaluate("() => sessionStorage.getItem('token')")
        print(f"Token in sessionStorage after failed validation: {token_after}")
        assert token_after is None, f"Expected token to be cleared, got {token_after}"
        ctx2.close()
        print("PASS: Test 2 (Invalid token handling)")

        # ── Test 3: Citizen cannot open /admin ───────────────────────────
        print("\n--- TEST 3: Citizen lands on /citizen and cannot open /admin ---")
        ctx3 = browser.new_context()
        page3 = ctx3.new_page()
        page3.goto("http://127.0.0.1:5173/login", wait_until="domcontentloaded")
        
        # Sign in as citizen (citizen@disaster.io / cit123)
        page3.fill("input#email", "citizen@disaster.io")
        page3.fill("input#password", "cit123")
        page3.click("button[type='submit']")
        page3.wait_for_timeout(2000)
        
        print(f"Citizen login landed on: {page3.url}")
        assert "/citizen" in page3.url, f"Expected citizen to land on /citizen, got {page3.url}"
        
        # Try to access /admin
        print("Citizen attempting to open /admin...")
        page3.goto("http://127.0.0.1:5173/admin", wait_until="domcontentloaded")
        page3.wait_for_timeout(1500)
        print(f"Citizen navigated to '/admin' -> redirected to: {page3.url}")
        assert "/admin" not in page3.url and "/citizen" in page3.url, f"Citizen was not blocked from /admin! Current: {page3.url}"
        
        # Try to access /admin/incidents
        print("Citizen attempting to open /admin/incidents...")
        page3.goto("http://127.0.0.1:5173/admin/incidents", wait_until="domcontentloaded")
        page3.wait_for_timeout(1500)
        print(f"Citizen navigated to '/admin/incidents' -> redirected to: {page3.url}")
        assert "/admin" not in page3.url and "/citizen" in page3.url, f"Citizen was not blocked from /admin/incidents! Current: {page3.url}"
        ctx3.close()
        print("PASS: Test 3 (Citizen /admin access blocked & redirected to Home)")

        # ── Test 4: Admin lands on /admin and sign out works ─────────────
        print("\n--- TEST 4: Admin lands on /admin and sign out clears session ---")
        ctx4 = browser.new_context()
        page4 = ctx4.new_page()
        page4.goto("http://127.0.0.1:5173/login", wait_until="domcontentloaded")
        
        # Sign in as admin (admin@disaster.io / admin123)
        page4.fill("input#email", "admin@disaster.io")
        page4.fill("input#password", "admin123")
        page4.click("button[type='submit']")
        page4.wait_for_timeout(2000)
        
        print(f"Admin login landed on: {page4.url}")
        assert "/admin" in page4.url, f"Expected admin to land on /admin, got {page4.url}"
        
        # Verify token is in sessionStorage (NOT in localStorage)
        sess_token = page4.evaluate("() => sessionStorage.getItem('token')")
        local_token = page4.evaluate("() => localStorage.getItem('token')")
        print(f"Admin session token in sessionStorage exists: {bool(sess_token)}")
        print(f"Admin session token in localStorage is None: {local_token is None}")
        assert sess_token is not None, "Token must be stored in sessionStorage"
        assert local_token is None, "Token must NOT be stored in localStorage"
        
        # Click Sign out
        print("Clicking Sign out button...")
        page4.click("button:has-text('Sign out')")
        page4.wait_for_timeout(1500)
        print(f"After sign out URL: {page4.url}")
        assert "/login" in page4.url, f"Expected /login after sign out, got {page4.url}"
        
        # Verify storage is wiped
        sess_after_logout = page4.evaluate("() => sessionStorage.getItem('token')")
        assert sess_after_logout is None, f"Expected empty sessionStorage after logout, got {sess_after_logout}"
        ctx4.close()
        print("PASS: Test 4 (Admin login & sign out session clearing)")

        # ── Test 5: New incognito window always starts at /login ─────────
        print("\n--- TEST 5: Fresh browser context always starts at /login ---")
        # Step A: Admin logs in in context A
        ctx_a = browser.new_context()
        page_a = ctx_a.new_page()
        page_a.goto("http://127.0.0.1:5173/login", wait_until="domcontentloaded")
        page_a.fill("input#email", "admin@disaster.io")
        page_a.fill("input#password", "admin123")
        page_a.click("button[type='submit']")
        page_a.wait_for_timeout(2000)
        assert "/admin" in page_a.url
        print("Context A: Admin successfully logged in on /admin")
        
        # Step B: Open completely new context B (simulating fresh incognito tab / restart)
        ctx_b = browser.new_context()
        page_b = ctx_b.new_page()
        page_b.goto("http://127.0.0.1:5173/", wait_until="domcontentloaded")
        page_b.wait_for_timeout(1500)
        print(f"Context B (Fresh session): Navigating to '/' landed on: {page_b.url}")
        assert "/login" in page_b.url, f"Context B should start at /login, but landed on {page_b.url}"
        ctx_a.close()
        ctx_b.close()
        print("PASS: Test 5 (Fresh browser context starts at /login)")

        browser.close()

    print("\n" + "="*60)
    print("ALL AUTH FLOW VERIFICATION TESTS PASSED SUCCESSFULLY!")
    print("="*60)

if __name__ == "__main__":
    run_tests()
