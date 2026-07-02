```gherkin
Feature: Web Login Page

  Background:
    Given the user navigates to the login page

  # 1. Valid credentials → redirected to dashboard
  Scenario: Successful login with valid credentials redirects to dashboard
    Given a registered user exists with username "alice@example.com" and password "C0rrectP@ss!"
    When the user enters username "alice@example.com" and password "C0rrectP@ss!"
    And the user clicks the "Sign In" button
    Then the user is redirected to the dashboard page
    And the page URL contains "/dashboard"

  # 2. Invalid password → error visible, no redirect
  Scenario Outline: Login fails with incorrect password and shows an error
    Given a registered user exists with username "<username>"
    When the user enters username "<username>" and password "<wrong_password>"
    And the user clicks the "Sign In" button
    Then an error message "Invalid username or password" is visible on the login page
    And the page URL does not contain "/dashboard"

    Examples:
      | username             | wrong_password  |
      | alice@example.com    | Wr0ngP@ss!      |
      | alice@example.com    | correctpass     |
      | alice@example.com    |                 |

  # 3. Unknown username → error visible
  Scenario: Login fails with an unregistered username and shows a generic error
    When the user enters username "ghost@unknown.com" and password "AnyP@ss123!"
    And the user clicks the "Sign In" button
    Then an error message "Invalid username or password" is visible on the login page
    And the page URL does not contain "/dashboard"

  # 4. Locked-out user → specific error, no retry hint that reveals user state
  Scenario: Locked-out user sees a lockout message that does not reveal account existence
    Given the user account "locked@example.com" has been administratively locked
    When the user enters username "locked@example.com" and password "AnyP@ss123!"
    And the user clicks the "Sign In" button
    Then an error message "Your account has been locked. Please contact support." is visible
    And the error message does not contain the text "incorrect password"
    And the error message does not contain the text "too many attempts"
    And the page URL does not contain "/dashboard"

  # 5. Forgot-password link works → email input form appears
  Scenario: Clicking the forgot-password link displays the email input form
    When the user clicks the "Forgot password?" link
    Then an email input field with label "Enter your email address" is visible
    And a "Send Reset Link" button is visible
    And the login username and password fields are no longer visible

  # 6. Session expiry after JWT TTL → user redirected to login on next action
  Scenario: Expired JWT session redirects the user to the login page on next action
    Given the user is authenticated and on the dashboard page
    And the JWT access token issued at login has expired after 15 minutes
    When the user performs an action that requires authentication
    Then the user is redirected to the login page
    And a message "Your session has expired. Please sign in again." is visible on the login page

  # 7. Brute-force lockout after 5 failed attempts → account temporarily locked
  Scenario: Account is temporarily locked after 5 consecutive failed login attempts
    Given a registered user exists with username "bob@example.com"
    When the user submits invalid credentials for "bob@example.com" 5 times consecutively
    And the user enters username "bob@example.com" and password "C0rrectP@ss!" on the sixth attempt
    And the user clicks the "Sign In" button
    Then an error message "Your account is temporarily locked due to multiple failed attempts. Try again later." is visible
    And the page URL does not contain "/dashboard"

  # 8. XSS injection in username field → input is escaped, no script executes
  Scenario: XSS payload in the username field is escaped and not executed
    When the user enters username "<script>alert('XSS')</script>" and password "IrrelevantP@ss1"
    And the user clicks the "Sign In" button
    Then no JavaScript alert dialog is displayed
    And the error message displayed on the page