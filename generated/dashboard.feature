```gherkin
Feature: SaaS Dashboard

  Background:
    Given the mock API server is running
    And the user is authenticated

  # 1. All widgets load within 3 seconds after auth
  Scenario: All dashboard widgets load within the performance budget
    Given the authenticated user has the "admin" role
    When the dashboard page finishes loading
    Then all widgets are visible within 3000 milliseconds

  # 2. Data displayed matches the authoritative mock API response
  Scenario: Widget data matches the mock API response
    Given the mock API returns the following response for "/api/metrics":
      | metric        | value |
      | Total Users   | 1024  |
      | Active Users  | 768   |
      | Revenue (USD) | 49500 |
    When the dashboard page finishes loading
    Then the "Metrics" widget displays:
      | metric        | value |
      | Total Users   | 1024  |
      | Active Users  | 768   |
      | Revenue (USD) | 49500 |

  # 3. Filter narrows the visible dataset correctly
  Scenario Outline: Filter reduces the visible rows in the data table
    Given the mock API returns 50 records for "/api/orders"
    And the dashboard page finishes loading
    When the user types "<filter_term>" into the table search field
    Then the table displays exactly <expected_count> rows
    And every visible row contains "<filter_term>" in at least one column

    Examples:
      | filter_term | expected_count |
      | pending     | 12             |
      | completed   | 30             |
      | refunded    | 8              |
      | zzz_no_match| 0              |

  # 4. Sort ascending and descending reorder the list correctly
  Scenario Outline: Sorting the data table reorders rows by the selected column
    Given the mock API returns a list of orders for "/api/orders"
    And the dashboard page finishes loading
    When the user clicks the "<column>" column header to sort "<direction>"
    Then the table rows are ordered by "<column>" in "<direction>" order

    Examples:
      | column      | direction  |
      | Date        | ascending  |
      | Date        | descending |
      | Amount      | ascending  |
      | Amount      | descending |
      | Customer    | ascending  |
      | Customer    | descending |

  # 5. Responsive layout: sidebar collapses to hamburger at 375px
  Scenario: Sidebar collapses to a hamburger menu on a 375px wide viewport
    Given the authenticated user has the "viewer" role
    And the viewport width is set to 375 pixels
    When the dashboard page finishes loading
    Then the sidebar navigation is not visible
    And a hamburger menu button is visible in the header
    When the user clicks the hamburger menu button
    Then the sidebar navigation slides into view

  # 6. Role-based visibility: admin sees Users widget; viewer does not
  Scenario Outline: Users widget visibility is controlled by role
    Given the authenticated user has the "<role>" role
    When the dashboard page finishes loading
    Then the "Users" widget is "<visibility>"

    Examples:
      | role   | visibility |
      | admin  | visible    |
      | viewer | not visible|

  # 7. Empty state renders a helpful message when no data exists
  Scenario: Empty state message is shown when the API returns zero records
    Given the mock API returns an empty list for "/api/orders"
    When the dashboard page finishes loading
    Then the "Orders" widget displays the empty state message "No orders found. Start by creating your first order."
    And no table rows are rendered inside the "Orders" widget

  # 8. Error state renders a retry button when the widget API returns 500
  Scenario: Retry button is displayed when a widget's API call returns HTTP 500
    Given the mock API returns HTTP 500 for "/api/metrics"
    When the dashboard page finishes loading
    Then the "Metrics" widget displays the error message "Something went wrong. Please try again."
    And a "Retry" button is visible inside the "Metrics" widget
    When the mock API is updated to return HTTP 200 for "/api/metrics"
    And the user clicks the "Retry" button inside the "Metrics" widget