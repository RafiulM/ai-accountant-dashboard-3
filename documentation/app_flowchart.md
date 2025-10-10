flowchart TD
A[User visits app] --> B{Authenticated}
B -->|No| C[Show login signup flow]
C --> D[User logs in or signs up]
D --> B
B -->|Yes| E[Load dashboard layout]
E --> F[Render ChatInput component]
F --> G[Send message to api chat endpoint]
G --> H[Call AI service]
H --> I{AI parses command}
I -->|AddExpense| J[Invoke add expense function]
I -->|QueryData| K[Invoke fetch data function]
J --> L[Write expense to db via Drizzle ORM]
K --> M[Read data from db via Drizzle ORM]
L --> N[AI sends confirmation message]
M --> O[Send data back to chat]
N --> F
O --> F
E --> P[Display financial charts]
P --> Q[Fetch chart data from db]
Q --> P