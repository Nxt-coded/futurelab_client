import React, { useState, useEffect, useCallback, useRef } from 'react';
import Editor, { loader, OnMount } from '@monaco-editor/react';
import toast from 'react-hot-toast';
import JsCodingStudio from './JsCodingStudio';
import AuthSecurityLab from './AuthSecurityLab';
import DsaArenaStudio from './DsaArenaStudio';
import UiCloneStudio from './UiCloneStudio';
import AiPromptLab from './AiPromptLab';
import {
  loadScopedJson,
  saveScopedJson,
  reportAdvanceCodingActivity,
  exportFilesAsZip,
} from '../utils/advanceCodingHelper';
import {
  DBState,
  DEFAULT_SEED_DB,
  loadSandboxDB,
  saveSandboxDB,
  createSandboxDB,
  SandboxExpressApp,
  VirtualFile,
  TrackedError,
  executeServerProject,
  parseErrorLocation,
  transpileJSX,
} from '../utils/mernSandboxRuntime';

loader.config({ paths: { vs: '/monaco/min/vs' } });

type RightPaneTab = 'preview' | 'api' | 'database' | 'challenges' | 'errors';

interface LearningConcept {
  term: string;
  standsFor: string;
  represents: string;
  explanation: string;
}

interface LearningStage {
  level: string;
  title: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced' | 'Mastery';
  visualCaption: string;
  objective: string;
  concepts: LearningConcept[];
  mission: string[];
  outcome: string;
  quiz: {
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  };
  hintFile: string;
  hintCode: string;
}

const LEARNING_CURVES: Record<'mern' | 'react' | 'github', LearningStage[]> = {
  mern: [
    {
      level: 'Stage 1 · Foundations',
      title: 'How an HTTP & Express Server Works',
      difficulty: 'Beginner',
      visualCaption:
        'Live Motion: A client request travels through Port 3000 (http), passes through express.json() middleware, matches your route, and sends JSON back.',
      objective:
        'Understand how Node.js creates a web server with the built-in http module and routes requests using Express.',
      concepts: [
        {
          term: "require('http') & http.createServer(app)",
          standsFor: 'HTTP = Hypertext Transfer Protocol (the language browsers and servers use to talk)',
          represents:
            'Represents the front door of your backend server listening on a port (like port 3000) for incoming network requests.',
          explanation:
            'Node.js has a built-in http module. Passing your Express app into http.createServer(app).listen(3000) opens port 3000 so browsers and API testers can reach your code.',
        },
        {
          term: "require('express') & express()",
          standsFor: 'Express = Minimalist Web Framework for Node.js',
          represents:
            'Represents the smart traffic controller that inspects each URL path (/api/hello) and HTTP method (GET, POST) and sends it to the right function.',
          explanation:
            'Without Express, you would have to manually parse URLs and headers with raw if/else blocks. Express gives you clean methods like app.get() and app.post().',
        },
        {
          term: 'app.use(express.json())',
          standsFor: 'JSON = JavaScript Object Notation | app.use() = Middleware Registration',
          represents:
            'Represents a security & translation checkpoint that unwraps incoming JSON text into a usable JavaScript object.',
          explanation:
            'Before any route runs, middleware executes in order. express.json() reads the raw text body of POST/PATCH requests and attaches the parsed object to req.body.',
        },
        {
          term: '(req, res) => { res.json(...) }',
          standsFor: 'req = Request Object | res = Response Object',
          represents:
            'req represents everything the user sent (URL, params, headers, body). res represents the reply envelope you send back.',
          explanation:
            'Every route handler receives (req, res). You read inputs from req (such as req.params.id or req.body.name) and finish the request using res.json(...) or res.status(404).json(...).',
        },
      ],
      mission: [
        'Select server.js in the left Project Files panel.',
        'Import http and express, initialize const app = express(), and enable express.json().',
        'Create a GET /api/hello route that returns JSON, then start listening on port 3000.',
        'Click "Run Server & App" and test GET /api/hello in the Endpoint Tester.',
      ],
      outcome:
        'You can boot a working Express + HTTP server from an empty file and receive live JSON responses.',
      quiz: {
        question: 'Why do we call app.use(express.json()) before defining routes?',
        options: [
          'To automatically start MongoDB',
          'To parse incoming JSON bodies into req.body',
          'To compile React JSX files',
        ],
        correctIndex: 1,
        explanation:
          'express.json() is middleware that reads JSON payloads on incoming requests and attaches them to req.body.',
      },
      hintFile: 'server.js',
      hintCode: `const http = require('http');\nconst express = require('express');\n\nconst app = express();\napp.use(express.json());\n\napp.get('/api/hello', (req, res) => {\n  res.json({ message: 'Hello from Express + HTTP!' });\n});\n\nhttp.createServer(app).listen(3000, () => {\n  console.log('Server running on port 3000');\n});`,
    },
    {
      level: 'Stage 2 · Dynamic Inputs',
      title: 'URL Params, Query Strings & POST Bodies',
      difficulty: 'Beginner',
      visualCaption:
        'Live Motion: Express extracts :id into req.params.id, ?filter= into req.query, and JSON payloads into req.body.',
      objective:
        'Read dynamic values sent by clients through route parameters, query strings, and JSON request bodies.',
      concepts: [
        {
          term: 'req.params (:id)',
          standsFor: 'Route Parameters = Named URL Segments Prefixed with a Colon (:)',
          represents:
            'Represents a wildcard slot in your URL path (e.g., /api/students/:id matches /api/students/42).',
          explanation:
            'Define app.get("/api/students/:id", ...) and read req.params.id inside your handler to look up a specific student.',
        },
        {
          term: 'req.query (?grade=SSS3)',
          standsFor: 'Query String Parameters = Key-Value Pairs After "?" in the URL',
          represents:
            'Represents optional search filters or sorting flags passed in the address bar.',
          explanation:
            'If a client requests /api/students?grade=SSS3, req.query.grade equals "SSS3".',
        },
        {
          term: 'app.post() & req.body',
          standsFor: 'HTTP POST = Method Used to Send New Data to Create a Resource',
          represents:
            'Represents a form submission or JSON payload arriving inside the request envelope.',
          explanation:
            'With app.use(express.json()) enabled, req.body gives you direct access to fields like req.body.name and req.body.grade.',
        },
      ],
      mission: [
        'In server.js, add a GET /api/greet/:name route that replies with { greeting: "Hello " + req.params.name }.',
        'Add a POST /api/echo route that reads req.body and returns { received: req.body } with status 201.',
        'Test both routes in the Endpoint Tester.',
      ],
      outcome:
        'You can build dynamic endpoints that accept URL parameters, filters, and JSON payloads.',
      quiz: {
        question: 'For route "/api/users/:userId" and request "/api/users/99", where is "99" stored?',
        options: ['req.body.userId', 'req.params.userId', 'req.query.userId'],
        correctIndex: 1,
        explanation: 'Colon-prefixed URL segments like :userId are parsed into req.params.userId.',
      },
      hintFile: 'server.js',
      hintCode: `app.get('/api/greet/:name', (req, res) => {\n  res.json({ greeting: 'Hello ' + req.params.name });\n});\n\napp.post('/api/echo', (req, res) => {\n  res.status(201).json({ received: req.body });\n});`,
    },
    {
      level: 'Stage 3 · Modular Architecture',
      title: 'Splitting Code Across Multiple Files',
      difficulty: 'Intermediate',
      visualCaption:
        'Live Motion: routes/students.js exports its Router, server.js imports it with require(), and mounts it at /api/students.',
      objective:
        'Organize a growing backend by separating route handlers into their own module and importing them into server.js.',
      concepts: [
        {
          term: 'express.Router()',
          standsFor: 'Router = Mini Express Sub-Application for Grouping Related Endpoints',
          represents:
            'Represents a dedicated department (e.g., all Student endpoints in one file, all Course endpoints in another).',
          explanation:
            'Instead of putting 50 routes inside server.js, express.Router() lets you define router.get("/"), router.post("/"), and router.delete("/:id") inside routes/students.js.',
        },
        {
          term: 'module.exports & require("./...")',
          standsFor: 'CommonJS Module Export & Relative File Import',
          represents:
            'Represents a bridge connecting separate files so code written in one file can be reused in another.',
          explanation:
            'At the bottom of routes/students.js, module.exports = router makes the router available. In server.js, require("./routes/students") loads that exact router.',
        },
        {
          term: 'app.use("/api/students", studentRoutes)',
          standsFor: 'Route Mounting = Attaching a Router to a Base URL Prefix',
          represents:
            'Represents assigning a street address prefix so every route inside studentRoutes automatically starts with /api/students.',
          explanation:
            'When mounted at /api/students, router.get("/") handles GET /api/students, and router.delete("/:id") handles DELETE /api/students/:id.',
        },
      ],
      mission: [
        'Click "+ File" and create routes/students.js.',
        'Create a router with express.Router(), add a GET / route, and export it with module.exports = router.',
        'In server.js, require("./routes/students") and mount it at /api/students using app.use().',
      ],
      outcome:
        'You can structure multi-file Node/Express projects cleanly using imports and modular routers.',
      quiz: {
        question: 'If router.get("/:id") is mounted with app.use("/api/students", router), what URL triggers it?',
        options: ['/students/:id', '/api/students/:id', '/:id/api/students'],
        correctIndex: 1,
        explanation:
          'Express combines the mount prefix (/api/students) with the router path (/:id) to form /api/students/:id.',
      },
      hintFile: 'routes/students.js',
      hintCode: `const express = require('express');\nconst router = express.Router();\n\nrouter.get('/', async (req, res) => {\n  const list = await db.collection('students').find({});\n  res.json(list);\n});\n\nmodule.exports = router;`,
    },
    {
      level: 'Stage 4 · Middleware Pipeline',
      title: 'Custom Middleware, Logging & next()',
      difficulty: 'Intermediate',
      visualCaption:
        'Live Motion: Requests pass through custom logger middleware first, call next(), and continue to the target route.',
      objective:
        'Build reusable middleware functions in separate files to log requests, validate headers, or guard protected routes.',
      concepts: [
        {
          term: '(req, res, next) => { ... next(); }',
          standsFor: 'next = Callback That Passes Control to the Next Middleware or Route',
          represents:
            'Represents a security checkpoint or tollbooth: inspect the request, log it, and wave it through with next().',
          explanation:
            'If middleware forgets to call next() (and does not send a response), the request hangs. Calling next() hands control to the matching route.',
        },
        {
          term: 'Named Exports ({ requestLogger })',
          standsFor: 'Object Destructuring Export / Import Pattern',
          represents:
            'Represents exporting multiple helper functions from one utility file instead of just a single default export.',
          explanation:
            'Export module.exports = { requestLogger } in middleware/logger.js and import it with const { requestLogger } = require("./middleware/logger").',
        },
      ],
      mission: [
        'Create middleware/logger.js using "+ File".',
        'Export a requestLogger(req, res, next) function that calls console.log(req.method, req.url) and then next().',
        'Import and register app.use(requestLogger) in server.js before your routes.',
      ],
      outcome:
        'You understand Express’s middleware chain and can write reusable request interceptors.',
      quiz: {
        question: 'What happens if custom middleware logs a request but forgets to call next() or res.send()?',
        options: [
          'The route still runs automatically',
          'The request stalls and never reaches the route',
          'Express deletes the route',
        ],
        correctIndex: 1,
        explanation: 'Express waits for either a response (res.json/send) or next() to advance the pipeline.',
      },
      hintFile: 'middleware/logger.js',
      hintCode: `function requestLogger(req, res, next) {\n  console.log('[' + req.method + '] ' + req.url);\n  next();\n}\n\nmodule.exports = { requestLogger };`,
    },
    {
      level: 'Stage 5 · Database Foundations',
      title: 'MongoDB Collections, Insert & Query',
      difficulty: 'Advanced',
      visualCaption:
        'Live Motion: Express routes await db.collection("students").insertOne() and find() to persist and retrieve documents.',
      objective:
        'Persist JSON documents in MongoDB collections and query them asynchronously.',
      concepts: [
        {
          term: 'CRUD & db.collection("students")',
          standsFor: 'CRUD = Create, Read, Update, Delete | Collection = Group of Documents',
          represents:
            'Represents a digital filing cabinet ("students") holding JSON documents with unique _id keys.',
          explanation:
            'Unlike SQL tables with rigid columns, MongoDB stores flexible JSON-like documents inside collections.',
        },
        {
          term: 'async / await with insertOne() & find()',
          standsFor: 'async/await = Asynchronous Syntax for Waiting on Database Operations',
          represents:
            'Represents waiting for MongoDB to finish saving or reading before sending res.json() back to the client.',
          explanation:
            'Mark your route async (req, res) => ... so you can await db.collection("students").insertOne({...}) and .find({}).',
        },
      ],
      mission: [
        'In routes/students.js, create a GET / route that awaits db.collection("students").find({}).',
        'Add a POST / route that inserts { name: req.body.name, xp: 100 } and returns HTTP 201.',
        'Open the MongoDB tab after sending a POST request to see your live document.',
      ],
      outcome:
        'You can store and retrieve persistent data in MongoDB from Express routes.',
      quiz: {
        question: 'Why must route handlers be marked "async" when using await db.collection(...)?',
        options: [
          'await can only be used inside async functions',
          'async makes CSS load faster',
          'MongoDB requires async for JSON.stringify',
        ],
        correctIndex: 0,
        explanation: 'JavaScript syntax requires a function to be declared async to use the await keyword.',
      },
      hintFile: 'routes/students.js',
      hintCode: `router.post('/', async (req, res) => {\n  const created = await db.collection('students').insertOne({\n    name: req.body.name || 'New Student',\n    xp: 100,\n  });\n  res.status(201).json(created.document);\n});`,
    },
    {
      level: 'Stage 6 · ObjectId & Mutations',
      title: 'Updating & Deleting with ObjectId',
      difficulty: 'Advanced',
      visualCaption:
        'Live Motion: String :id is wrapped in new ObjectId(req.params.id) so findOneAndUpdate and findOneAndDelete match the exact _id.',
      objective:
        'Safely update and delete specific MongoDB documents by converting route IDs into ObjectId instances.',
      concepts: [
        {
          term: 'new ObjectId(req.params.id)',
          standsFor: 'ObjectId = MongoDB 24-Character Unique Identifier Type',
          represents:
            'Represents an ID badge converter: URLs give text strings, so ObjectId(...) converts that string into MongoDB’s native ID type.',
          explanation:
            'Wrapping req.params.id in new ObjectId(req.params.id) guarantees an exact match against MongoDB _id fields.',
        },
        {
          term: 'findOneAndUpdate ($set, $inc) & findOneAndDelete',
          standsFor: 'Atomic Update Operators ($set = Replace Field, $inc = Increment Number)',
          represents:
            'Represents surgical edits: update just one field (like adding +10 XP) or remove a single record without touching others.',
          explanation:
            'Use { $inc: { xp: 10 } } to add points, or findOneAndDelete({ _id: new ObjectId(req.params.id) }) to delete and return the removed document.',
        },
      ],
      mission: [
        'Add a PATCH /:id route that updates a student using findOneAndUpdate and $set / $inc.',
        'Add a DELETE /:id route using findOneAndDelete({ _id: new ObjectId(req.params.id) }).',
        'Return HTTP 404 if no matching student is found.',
      ],
      outcome:
        'You can implement complete Create, Read, Update, and Delete (CRUD) APIs with ObjectId safety.',
      quiz: {
        question: 'Which MongoDB operator adds 10 to an existing "xp" number without overwriting it?',
        options: ['$set: { xp: 10 }', '$inc: { xp: 10 }', '$push: { xp: 10 }'],
        correctIndex: 1,
        explanation: '$inc increments a numeric field by the given amount, whereas $set replaces it.',
      },
      hintFile: 'routes/students.js',
      hintCode: `router.delete('/:id', async (req, res) => {\n  const deleted = await db.collection('students').findOneAndDelete({\n    _id: new ObjectId(req.params.id),\n  });\n  if (!deleted) return res.status(404).json({ error: 'Not found' });\n  res.json({ deleted });\n});`,
    },
    {
      level: 'Stage 7 · Full-Stack Integration',
      title: 'Connecting React Frontend to Express API',
      difficulty: 'Mastery',
      visualCaption:
        'Live Motion: App.jsx calls fetch("/api/students"), receives JSON from Express, and renders live database records in React.',
      objective:
        'Bridge your backend and frontend by fetching Express API routes from React and rendering live MongoDB data.',
      concepts: [
        {
          term: 'fetch("/api/students") & res.json()',
          standsFor: 'Fetch API = Built-in Browser HTTP Client for Calling Backend Endpoints',
          represents:
            'Represents the messenger carrying requests from your React UI to your Express server and bringing JSON back.',
          explanation:
            'Call await fetch("/api/students"), parse the JSON with await res.json(), and store the array in React state via setStudents(data).',
        },
        {
          term: 'Full-Stack Data Roundtrip',
          standsFor: 'React UI → Express Router → MongoDB → JSON Response → UI Re-render',
          represents:
            'Represents the complete MERN (MongoDB, Express, React, Node) loop working together in one workspace.',
          explanation:
            'When a user submits a form in App.jsx, POST /api/students saves it to MongoDB, and reloading the list updates the UI immediately.',
        },
      ],
      mission: [
        'Open App.jsx in your MERN workspace.',
        'Use React.useEffect() + fetch("/api/students") to load students from your Express server.',
        'Click "Run Server & App" and switch to the React App tab to see live backend data rendered in the UI.',
      ],
      outcome:
        'You can connect a React frontend to an Express + MongoDB backend end-to-end.',
      quiz: {
        question: 'In a full-stack MERN app, what converts the HTTP response from fetch() into a JavaScript array/object?',
        options: ['JSON.stringify(res)', 'await res.json()', 'new ObjectId(res)'],
        correctIndex: 1,
        explanation: 'await res.json() parses the response stream into a usable JavaScript object or array.',
      },
      hintFile: 'App.jsx',
      hintCode: `function App() {\n  const [students, setStudents] = React.useState([]);\n  React.useEffect(() => {\n    fetch('/api/students').then((r) => r.json()).then(setStudents);\n  }, []);\n  return <pre>{JSON.stringify(students, null, 2)}</pre>;\n}`,
    },
    {
      level: 'Stage 8 · Testing & Debugging',
      title: 'Endpoint Testing & Live Error Tracking',
      difficulty: 'Mastery',
      visualCaption:
        'Live Motion: Endpoint Tester fires HTTP requests and displays status codes (200/201/404/500), while the Error Scanner pinpoints bugs.',
      objective:
        'Verify every route with HTTP methods & JSON payloads, and diagnose syntax or runtime bugs using the Error Tracker.',
      concepts: [
        {
          term: 'HTTP Status Codes (200, 201, 404, 500)',
          standsFor: 'Standardized 3-Digit Server Result Codes',
          represents:
            'Represents traffic lights for APIs: 2xx (Green/Success), 4xx (Yellow/Client Mistake or Not Found), 5xx (Red/Server Crash).',
          explanation:
            '200 OK means data returned; 201 Created means a new record was saved; 404 Not Found means that ID/URL does not exist; 500 means your server code threw an error.',
        },
        {
          term: 'try { ... } catch (error)',
          standsFor: 'Exception Handling Block for Safe Async Execution',
          represents:
            'Represents a safety net under a tightrope: if a database call or JSON parse fails, catch(error) catches it cleanly instead of crashing.',
          explanation:
            'Inside catch(error), send res.status(500).json({ error: "Failed", details: error.message }) so you immediately see what went wrong.',
        },
        {
          term: 'Stack Trace & Jump to Line',
          standsFor: 'Stack Trace = Exact Call History Showing Where an Error Occurred',
          represents:
            'Represents a GPS pin on your code showing the exact filename and line number of a typo or undefined variable.',
          explanation:
            'Whenever a syntax, import, or runtime error occurs, the Errors tab logs the file, line number, and a Jump to Line button that highlights the line in Monaco.',
        },
      ],
      mission: [
        'Run your server and click a route pill in the Endpoint Tester.',
        'Send a POST request with a JSON body, copy the returned _id, then test DELETE /api/students/<_id>.',
        'Try introducing a small typo intentionally, watch the Errors tab catch it, and use "Jump to Line" to fix it.',
      ],
      outcome:
        'You can independently test APIs, interpret HTTP responses, and debug multi-file backend code.',
      quiz: {
        question: 'Which HTTP status code is best to return when a student ID does not exist in MongoDB?',
        options: ['200 OK', '404 Not Found', '301 Moved'],
        correctIndex: 1,
        explanation:
          '404 Not Found clearly tells the client that the requested resource ID does not exist.',
      },
      hintFile: 'server.js',
      hintCode: `// Example POST body for Endpoint Tester:\n// {\n//   "name": "David Okafor",\n//   "grade": "SSS 3"\n// }`,
    },
  ],
  react: [
    {
      level: 'Stage 1 · Foundations',
      title: 'Components, JSX & Tailwind Utility Classes',
      difficulty: 'Beginner',
      visualCaption:
        'Live Motion: Your JSX + Tailwind utility classes compile into a live styled UI card inside the browser preview.',
      objective:
        'Understand how React components return JSX and how Tailwind CSS styles interfaces directly with utility classes.',
      concepts: [
        {
          term: 'Function Component & JSX',
          standsFor: 'JSX = JavaScript XML (HTML-like syntax written inside JavaScript)',
          represents:
            'Represents a reusable UI blueprint (a Lego brick) that describes what should appear on screen.',
          explanation:
            'A React component is a JavaScript function starting with a capital letter (like App) that returns JSX. Every React project starts from export default function App().',
        },
        {
          term: 'Tailwind CSS Utility Classes',
          standsFor: 'Utility-First CSS = Small Single-Purpose Style Classes (p-6, bg-slate-950, text-sky-400)',
          represents:
            'Represents instant style stickers you attach directly to elements instead of hunting through separate CSS files.',
          explanation:
            'For example, p-6 means padding: 1.5rem, rounded-xl means rounded corners, and font-black means extra-bold text.',
        },
        {
          term: 'className="..."',
          standsFor: 'JSX Attribute Equivalent of HTML’s class="..."',
          represents:
            'Represents the bridge between JSX and CSS classes without conflicting with JavaScript’s "class" keyword.',
          explanation:
            'Because JSX is transformed into JavaScript, React uses className="..." so JavaScript never confuses it with class MyClass {}.',
        },
      ],
      mission: [
        'Open src/App.jsx in the left Project Files panel.',
        'Write an exported App() function returning a styled container with a heading and short description.',
        'Click "Run Server & App" to see your component render in the Live Preview.',
      ],
      outcome:
        'You can build and style your first React component from a blank file using Tailwind CSS.',
      quiz: {
        question: 'Why does React JSX use className instead of class?',
        options: [
          'Tailwind does not support class',
          '"class" is a reserved JavaScript keyword',
          'className makes the font larger',
        ],
        correctIndex: 1,
        explanation:
          'JSX compiles to JavaScript, where "class" is reserved for ES6 classes, so React uses className.',
      },
      hintFile: 'src/App.jsx',
      hintCode: `import React from 'react';\n\nexport default function App() {\n  return (\n    <div className="min-h-full p-6 bg-slate-950 text-white">\n      <h1 className="text-2xl font-black text-sky-400">My First React App</h1>\n      <p className="mt-2 text-slate-300">Styled with Tailwind CSS!</p>\n    </div>\n  );\n}`,
    },
    {
      level: 'Stage 2 · Interactivity',
      title: 'Making UIs Dynamic with useState',
      difficulty: 'Beginner',
      visualCaption:
        'Live Motion: User Click → setCount(n + 1) → React State Updates → Component Re-renders Automatically.',
      objective:
        'Store changing values (inputs, counters, toggles) in React state so the screen updates automatically when users interact.',
      concepts: [
        {
          term: 'const [count, setCount] = useState(0)',
          standsFor: 'useState = React Hook for Component Memory (State)',
          represents:
            'Represents a live scoreboard: count holds the current score, and setCount is the button that updates the scoreboard and refreshes the screen.',
          explanation:
            'Normal variables reset on every render, but useState remembers values between renders and triggers a UI update whenever setCount() is called.',
        },
        {
          term: 'onClick & onChange Event Handlers',
          standsFor: 'Event Listeners Attached Directly to JSX Elements',
          represents:
            'Represents nerve endings on buttons and inputs that react immediately when a user clicks or types.',
          explanation:
            'Pass a function like onClick={() => setCount(count + 1)} or onChange={(e) => setName(e.target.value)} to connect user actions to state.',
        },
      ],
      mission: [
        'Import { useState } from "react" at the top of src/App.jsx.',
        'Create a state variable (e.g., count or name) and display it inside curly braces { } in JSX.',
        'Add a button or input that updates the state and test it live in the Preview pane.',
      ],
      outcome:
        'You can build interactive UI elements that react immediately to user clicks and typing.',
      quiz: {
        question: 'What happens when you call the setter function from useState (e.g., setCount(5))?',
        options: [
          'Nothing until you refresh the browser',
          'React updates the state and re-renders the component',
          'It deletes the file',
        ],
        correctIndex: 1,
        explanation:
          'Calling the state setter tells React the data changed, triggering an automatic UI re-render.',
      },
      hintFile: 'src/App.jsx',
      hintCode: `import React, { useState } from 'react';\n\nexport default function App() {\n  const [count, setCount] = useState(0);\n  return (\n    <div className="min-h-full p-6 bg-slate-950 text-white space-y-4">\n      <h1 className="text-2xl font-black text-sky-400">Clicks: {count}</h1>\n      <button\n        onClick={() => setCount(count + 1)}\n        className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 font-bold"\n      >\n        Add +1\n      </button>\n    </div>\n  );\n}`,
    },
    {
      level: 'Stage 3 · Lists & Conditionals',
      title: 'Conditional Rendering & Dynamic .map() Lists',
      difficulty: 'Intermediate',
      visualCaption:
        'Live Motion: An array of items flows through .map() to generate styled JSX cards, while conditionals toggle UI blocks.',
      objective:
        'Render arrays of data dynamically with .map() and show or hide UI elements based on state conditions.',
      concepts: [
        {
          term: 'items.map((item) => <Card key={item.id} />)',
          standsFor: 'Array.prototype.map = Transform Each Data Item Into a JSX Element',
          represents:
            'Represents an assembly line: feed in 5 student objects and automatically output 5 styled UI cards.',
          explanation:
            'Always include a unique key={item.id} on the outermost element inside .map() so React can track changes efficiently.',
        },
        {
          term: 'isOpen && <Panel /> & Ternary (? :)',
          standsFor: 'Logical AND (&&) & Ternary Conditional Expression in JSX',
          represents:
            'Represents a light switch in your UI: render a modal, badge, or empty message only when a condition is true.',
          explanation:
            'Use {items.length === 0 ? <Empty /> : <List />} for either/or branches, or {showTip && <Tip />} for show/hide.',
        },
      ],
      mission: [
        'Create an array of topics in src/App.jsx using useState(["HTML", "CSS", "React"]).',
        'Render the array using topics.map((topic, i) => <li key={i}>{topic}</li>).',
        'Add a toggle button that conditionally shows or hides the list.',
      ],
      outcome:
        'You can render dynamic data lists and build state-driven conditional interfaces.',
      quiz: {
        question: 'Why does React ask for a unique "key" prop when rendering lists with .map()?',
        options: [
          'To encrypt the array',
          'So React can identify which items changed, added, or removed',
          'To apply Tailwind colors',
        ],
        correctIndex: 1,
        explanation: 'Unique keys help React’s diffing algorithm update only the items that actually changed.',
      },
      hintFile: 'src/App.jsx',
      hintCode: `const [items] = useState(['HTML', 'Tailwind', 'React']);\nreturn (\n  <ul className="space-y-2">\n    {items.map((item) => (\n      <li key={item} className="p-3 rounded-lg bg-slate-900">{item}</li>\n    ))}\n  </ul>\n);`,
    },
    {
      level: 'Stage 4 · Reusable Components',
      title: 'Importing Components & Props',
      difficulty: 'Intermediate',
      visualCaption:
        'Live Motion: App.jsx passes different prop pills (label="Code", label="AI") down into reusable Badge.jsx components.',
      objective:
        'Break your UI into reusable component files and pass data between them using props.',
      concepts: [
        {
          term: 'Multi-File Imports (import Badge from "./components/Badge")',
          standsFor: 'ES Module Import & Default Export',
          represents:
            'Represents organizing your app into clean folders so each UI piece lives in its own file.',
          explanation:
            'Create focused components in src/components/ (like Badge.jsx), export them with export default, and import them into src/App.jsx.',
        },
        {
          term: 'Props ({ label, children })',
          standsFor: 'props = Properties (Read-Only Inputs Passed to a Component)',
          represents:
            'Represents customizing the same stamp with different words: one Badge component can render "Active", "Winner", or "SSS 3".',
          explanation:
            'Pass attributes like <Badge label="Active" /> from the parent and destructure them in the child: function Badge({ label }).',
        },
      ],
      mission: [
        'Click "+ File" and create src/components/Badge.jsx.',
        'Export a Badge({ label }) component styled with Tailwind.',
        'Import Badge into src/App.jsx and render it 2–3 times with different labels.',
      ],
      outcome:
        'You can design modular React apps by composing small, reusable components.',
      quiz: {
        question: 'How do you pass data from App.jsx down into a child component like Badge.jsx?',
        options: ['Through props like <Badge label="New" />', 'Through package.json', 'Through console.log'],
        correctIndex: 0,
        explanation:
          'Props are the standard way parent components pass data down to child components in React.',
      },
      hintFile: 'src/components/Badge.jsx',
      hintCode: `import React from 'react';\n\nexport default function Badge({ label }) {\n  return (\n    <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold">\n      {label}\n    </span>\n  );\n}`,
    },
    {
      level: 'Stage 5 · Side Effects',
      title: 'Lifecycle & Timers with useEffect',
      difficulty: 'Advanced',
      visualCaption:
        'Live Motion: Component mounts → useEffect runs once ([]) → starts timer or fetches data → cleans up on unmount.',
      objective:
        'Run code automatically when a component appears or when specific state values change using useEffect.',
      concepts: [
        {
          term: 'useEffect(() => { ... }, [deps])',
          standsFor: 'Side-Effect Hook Synchronizing React with External Systems (Timers, APIs)',
          represents:
            'Represents an automatic trigger that fires right after the component renders on screen.',
          explanation:
            'Pass [] as the dependency array to run once on mount, or [count] to re-run whenever count changes.',
        },
        {
          term: 'Cleanup Function (return () => clearInterval(id))',
          standsFor: 'Teardown Callback Executed Before Re-run or Unmount',
          represents:
            'Represents turning off the lights when you leave a room so background timers never leak memory.',
          explanation:
            'If useEffect starts a setInterval, always return a cleanup function that calls clearInterval(id).',
        },
      ],
      mission: [
        'Import { useState, useEffect } from "react" in src/App.jsx.',
        'Add a useEffect with [] that increments a seconds counter every 1000ms using setInterval.',
        'Return () => clearInterval(timer) inside useEffect for clean teardown.',
      ],
      outcome:
        'You can manage timers, subscriptions, and mount-time effects safely in React.',
      quiz: {
        question: 'What does passing an empty array [] as the second argument to useEffect mean?',
        options: [
          'Run on every single keystroke',
          'Run only once when the component first mounts',
          'Never run the effect',
        ],
        correctIndex: 1,
        explanation: 'An empty dependency array [] tells React the effect depends on nothing, so it runs once on mount.',
      },
      hintFile: 'src/App.jsx',
      hintCode: `useEffect(() => {\n  const id = setInterval(() => setSec((s) => s + 1), 1000);\n  return () => clearInterval(id);\n}, []);`,
    },
    {
      level: 'Stage 6 · Forms & State Flow',
      title: 'Controlled Forms & Lifting State Up',
      difficulty: 'Advanced',
      visualCaption:
        'Live Motion: Child form submits input → calls parent onAdd(item) callback → parent updates shared list state.',
      objective:
        'Handle form submissions cleanly without page reloads and share state across sibling components.',
      concepts: [
        {
          term: 'onSubmit={(e) => { e.preventDefault(); ... }}',
          standsFor: 'Form Submit Handler Preventing Default Browser Page Reload',
          represents:
            'Represents intercepting the browser’s old-school page refresh so React can handle the form smoothly in-memory.',
          explanation:
            'Always call e.preventDefault() inside onSubmit, validate the input, update state, and clear the input field.',
        },
        {
          term: 'Lifting State Up',
          standsFor: 'Moving Shared State to the Closest Common Parent Component',
          represents:
            'Represents a shared family whiteboard in App.jsx where one child writes new items and another child displays them.',
          explanation:
            'Pass a callback prop like onAdd={(text) => setTasks([...tasks, text])} down to the form component.',
        },
      ],
      mission: [
        'Build a <form onSubmit={handleSubmit}> with a controlled <input value={text} onChange={...} />.',
        'Prevent empty submissions with if (!text.trim()) return;',
        'Append the new item to your list state and reset setText("").',
      ],
      outcome:
        'You can build responsive, validated forms and coordinate state across multiple components.',
      quiz: {
        question: 'Why do we call e.preventDefault() inside a React form’s onSubmit handler?',
        options: [
          'To stop the browser from reloading the entire page',
          'To clear Tailwind styles',
          'To submit the form twice',
        ],
        correctIndex: 0,
        explanation: 'Default HTML form submission reloads the page, which wipes React’s in-memory state.',
      },
      hintFile: 'src/App.jsx',
      hintCode: `const handleSubmit = (e) => {\n  e.preventDefault();\n  if (!text.trim()) return;\n  setItems((prev) => [...prev, text.trim()]);\n  setText('');\n};`,
    },
    {
      level: 'Stage 7 · Interactive Polish',
      title: 'Hover, Focus, Transitions & Custom CSS',
      difficulty: 'Mastery',
      visualCaption:
        'Live Motion: Hover/Focus states + transition-all + src/index.css custom keyframes give buttons tactile studio polish.',
      objective:
        'Combine Tailwind interactive variants (hover:, focus:, active:) with custom rules in src/index.css.',
      concepts: [
        {
          term: 'Interactive Variants (hover:, focus:ring-2, active:scale-95)',
          standsFor: 'Pseudo-Class State Modifiers in Tailwind CSS',
          represents:
            'Represents tactile feedback so buttons subtly lift, glow, or press down when hovered or clicked.',
          explanation:
            'Pair transition-all duration-200 with hover:bg-indigo-500 and active:scale-95 for smooth micro-interactions.',
        },
        {
          term: 'src/index.css Custom Rules',
          standsFor: 'CSS = Cascading Style Sheets',
          represents:
            'Represents your custom paintbrush for special glows, animations, or gradients that go beyond standard utility classes.',
          explanation:
            'Any custom class you write in src/index.css (like .card-glow) is injected directly into the Live Preview.',
        },
      ],
      mission: [
        'Open src/index.css and define a custom .card-glow class.',
        'Apply card-glow plus hover:-translate-y-0.5 transition-all to a card in src/App.jsx.',
        'Test hovering and clicking the elements in Live Preview.',
      ],
      outcome:
        'You can craft polished, tactile interfaces with smooth transitions and custom CSS.',
      quiz: {
        question: 'Which Tailwind utility makes hover color and transform changes animate smoothly?',
        options: ['transition-all duration-200', 'animate-none', 'static'],
        correctIndex: 0,
        explanation: 'transition-all duration-200 smoothly interpolates CSS property changes over 200ms.',
      },
      hintFile: 'src/index.css',
      hintCode: `@tailwind base;\n@tailwind components;\n@tailwind utilities;\n\n.card-glow {\n  box-shadow: 0 10px 30px rgba(56, 189, 248, 0.2);\n}`,
    },
    {
      level: 'Stage 8 · Responsive Architecture',
      title: 'Mobile-First Layouts with Flexbox & Grid',
      difficulty: 'Mastery',
      visualCaption:
        'Live Motion: Responsive grid automatically adapts from 1 column on Mobile to 2 columns on Desktop (md:grid-cols-2).',
      objective:
        'Build layouts that adapt seamlessly across phones, tablets, and desktops using Tailwind breakpoints.',
      concepts: [
        {
          term: 'Responsive Prefixes (sm:, md:, lg:)',
          standsFor: 'Breakpoint Modifiers (sm ≥ 640px, md ≥ 768px, lg ≥ 1024px)',
          represents:
            'Represents automatic layout rules that rearrange cards depending on whether the user is on a phone or a laptop.',
          explanation:
            'Tailwind is mobile-first: grid-cols-1 applies to phones by default, and md:grid-cols-2 switches to two columns on tablets and desktops.',
        },
        {
          term: 'Flexbox vs CSS Grid (flex vs grid)',
          standsFor: '1D Row/Column Alignment (flex) vs 2D Multi-Column Layouts (grid)',
          represents:
            'Use flex for navbars and button rows; use grid for card dashboards and galleries.',
          explanation:
            'Combine flex items-center justify-between for headers and grid grid-cols-1 md:grid-cols-2 gap-4 for card grids.',
        },
      ],
      mission: [
        'Wrap your cards in <div className="grid grid-cols-1 md:grid-cols-2 gap-4">.',
        'Click "Run Server & App" to update Live Preview.',
        'Toggle between Desktop and Mobile in the Live Preview toolbar to verify both layouts.',
      ],
      outcome:
        'You can ship responsive, production-ready React + Tailwind interfaces for any screen size.',
      quiz: {
        question: 'What does "grid-cols-1 md:grid-cols-2" do?',
        options: [
          'Shows 1 column on mobile and 2 columns on medium/desktop screens',
          'Hides the grid on mobile',
          'Creates 12 columns everywhere',
        ],
        correctIndex: 0,
        explanation:
          'Tailwind is mobile-first: grid-cols-1 applies to small screens, and md:grid-cols-2 activates at medium widths and above.',
      },
      hintFile: 'src/App.jsx',
      hintCode: `<div className="grid grid-cols-1 md:grid-cols-2 gap-4">\n  <div className="p-4 rounded-xl bg-slate-900">Card 1</div>\n  <div className="p-4 rounded-xl bg-slate-900">Card 2</div>\n</div>`,
    },
  ],
  github: [
    {
      level: 'Stage 1 · Foundations',
      title: 'What is Git vs GitHub & First Setup',
      difficulty: 'Beginner',
      visualCaption:
        'Live Motion: Git tracks code snapshots locally on your computer; GitHub hosts those repositories in the cloud for backup and teamwork.',
      objective:
        'Understand the difference between Git (local version control) and GitHub (cloud hosting), and configure your developer identity.',
      concepts: [
        {
          term: 'Git vs GitHub',
          standsFor: 'Git = Local Version Control System | GitHub = Cloud Hosting Platform for Git Repos',
          represents:
            'Git is like the "Save History" engine on your laptop; GitHub is like Google Drive for code where teams share and review projects.',
          explanation:
            'You can use Git offline on your own machine to track every change. You connect to GitHub when you want to back up your code or collaborate with others.',
        },
        {
          term: 'git --version & git config',
          standsFor: 'CLI = Command-Line Interface Configuration',
          represents:
            'Signing your name on every code snapshot you save so teammates know who wrote each change.',
          explanation:
            'Run git --version to verify Git is installed, and git config --global user.name "Your Name" to set your author name.',
        },
      ],
      mission: [
        'In the Git Terminal on the right, type git --version to verify Git is ready.',
        'Watch how misspelling a command (like gti --version) triggers a real terminal error.',
      ],
      outcome:
        'You understand how Git and GitHub work together and can run basic Git CLI commands.',
      quiz: {
        question: 'What is the main difference between Git and GitHub?',
        options: [
          'Git is a local version control tool; GitHub is a cloud platform that hosts Git repositories',
          'GitHub runs offline and Git only works in a browser',
          'They are two completely unrelated programming languages',
        ],
        correctIndex: 0,
        explanation: 'Git tracks versions locally on your computer, while GitHub hosts and syncs Git repos online.',
      },
      hintFile: 'Terminal',
      hintCode: `git --version\ngit config --global user.name "FutureLab Builder"`,
    },
    {
      level: 'Stage 2 · Starting a Repo',
      title: 'Initializing & Cloning Repositories',
      difficulty: 'Beginner',
      visualCaption:
        'Live Motion: git init creates a hidden .git tracker in your folder; git clone copies an existing repo from GitHub to your laptop.',
      objective:
        'Create a brand-new Git repository from scratch or download an existing one from GitHub.',
      concepts: [
        {
          term: 'git init',
          standsFor: 'Initialize = Turn a Normal Folder Into a Tracked Git Repository',
          represents:
            'Installing a security camera (.git folder) inside your project directory to watch every file change.',
          explanation:
            'Run git init once inside a new project folder. It creates a hidden .git folder where all commit history lives.',
        },
        {
          term: 'git clone <repo-url>',
          standsFor: 'Clone = Download a Full Copy of a Remote Repository + Its History',
          represents:
            'Making an exact local copy of a GitHub project so you can run and edit it on your machine.',
          explanation:
            'Example: git clone https://github.com/futurelab/app.git creates the folder and connects it to GitHub automatically.',
        },
      ],
      mission: [
        'Practice initializing a new repository in the terminal by typing git init.',
      ],
      outcome:
        'You can start tracking new projects with git init or copy existing ones with git clone.',
      quiz: {
        question: 'Which command turns an existing local project folder into a Git repository?',
        options: ['git start', 'git init', 'git push'],
        correctIndex: 1,
        explanation: 'git init initializes a new .git repository in the current folder.',
      },
      hintFile: 'Terminal',
      hintCode: `git init`,
    },
    {
      level: 'Stage 3 · Staging Changes',
      title: 'Checking Status & Staging with git add',
      difficulty: 'Beginner',
      visualCaption:
        'Live Motion: Modified files move from Working Directory → Staging Area when you run git add .',
      objective:
        'Inspect modified files with git status and prepare them for a commit using the Staging Area.',
      concepts: [
        {
          term: 'git status',
          standsFor: 'Status Check = Shows Untracked, Modified, and Staged Files',
          represents:
            'Your dashboard before saving: red files are unsaved changes, green files are staged and ready to commit.',
          explanation:
            'Run git status anytime you are unsure what branch you are on or which files have changed.',
        },
        {
          term: 'git add . (or git add <file>)',
          standsFor: 'Stage = Add Selected Changes Into the Next Snapshot Box',
          represents:
            'Packing items into a shipping box before sealing it. Only staged files are included in your next commit.',
          explanation:
            'Use git add index.html to stage one file, or git add . to stage all changed files in the current folder.',
        },
      ],
      mission: [
        'Stage all modified files in the scenario by typing git add . in the terminal.',
      ],
      outcome:
        'You can inspect project changes and stage exact files before committing.',
      quiz: {
        question: 'What does the dot (.) mean in "git add ."?',
        options: [
          'Delete all files',
          'Stage all modified and new files in the current directory',
          'Push directly to GitHub',
        ],
        correctIndex: 1,
        explanation: 'In terminal commands, "." represents the current directory and everything inside it.',
      },
      hintFile: 'Terminal',
      hintCode: `git status\ngit add .`,
    },
    {
      level: 'Stage 4 · Saving Snapshots',
      title: 'Committing Changes & Reading History',
      difficulty: 'Intermediate',
      visualCaption:
        'Live Motion: Staged files are permanently sealed with a unique hash ID into Local Repo history via git commit -m "..."',
      objective:
        'Save meaningful project checkpoints with git commit and review past commits using git log.',
      concepts: [
        {
          term: 'git commit -m "message"',
          standsFor: '-m = Inline Commit Message Flag',
          represents:
            'Sealing the shipping box with a clear label (e.g., "Add login form") and stamping it with a unique ID.',
          explanation:
            'Always write a short, descriptive message inside quotes after -m. Without -m "...", Git opens a text editor.',
        },
        {
          term: 'git log',
          standsFor: 'Commit History Log',
          represents:
            'A timeline of every saved checkpoint showing who made it, when, and their commit message.',
          explanation:
            'Run git log --oneline for a compact list of commits.',
        },
      ],
      mission: [
        'Save your staged changes by typing git commit -m "Initial commit" (any clear message inside quotes works).',
      ],
      outcome:
        'You can record clean, reversible checkpoints in your project history.',
      quiz: {
        question: 'What happens if you forget -m "message" when running git commit?',
        options: [
          'Git throws an error or opens a terminal text editor asking for a message',
          'Git automatically deletes your staged files',
          'Git pushes to GitHub without a message',
        ],
        correctIndex: 0,
        explanation: 'Every Git commit requires a non-empty message describing the change.',
      },
      hintFile: 'Terminal',
      hintCode: `git commit -m "Initial commit"`,
    },
    {
      level: 'Stage 5 · Connecting to GitHub',
      title: 'Linking Remotes & Pushing Code',
      difficulty: 'Intermediate',
      visualCaption:
        'Live Motion: Local commits travel over HTTPS to your GitHub cloud repository when you run git push -u origin main.',
      objective:
        'Link a local repository to GitHub and upload your commits using git remote and git push.',
      concepts: [
        {
          term: 'git remote add origin <url>',
          standsFor: 'origin = Standard Nickname for Your Primary GitHub Repository URL',
          represents:
            'Saving your GitHub repository’s web address as a contact named "origin" so you don’t have to type the URL every time.',
          explanation:
            'You only need to add origin once per project (or git clone sets it automatically).',
        },
        {
          term: 'git push -u origin main',
          standsFor: 'Push = Upload Local Commits to GitHub | -u = Remember Upstream Branch',
          represents:
            'Syncing your laptop’s saved checkpoints up to GitHub so teammates and instructors can see your work.',
          explanation:
            'After using -u the first time, future uploads only need git push.',
        },
      ],
      mission: [
        'Upload your local commits to GitHub by typing git push -u origin main in the terminal.',
      ],
      outcome:
        'You can publish local projects to GitHub and keep your remote repository up to date.',
      quiz: {
        question: 'In "git push -u origin main", what does "origin" refer to?',
        options: [
          'Your local computer’s hard drive',
          'The nickname for your remote GitHub repository URL',
          'A CSS framework',
        ],
        correctIndex: 1,
        explanation: '"origin" is the default alias for the remote repository URL on GitHub.',
      },
      hintFile: 'Terminal',
      hintCode: `git push -u origin main`,
    },
    {
      level: 'Stage 6 · Syncing Updates',
      title: 'Pulling & Fetching Team Changes',
      difficulty: 'Intermediate',
      visualCaption:
        'Live Motion: New commits on GitHub flow down into your local branch when you run git pull.',
      objective:
        'Keep your local workspace synchronized with updates pushed by teammates on GitHub.',
      concepts: [
        {
          term: 'git pull (origin main)',
          standsFor: 'Pull = Fetch Remote Changes + Merge Them Into Your Current Branch',
          represents:
            'Downloading the latest work your teammates pushed to GitHub so your laptop has the newest code.',
          explanation:
            'Always run git pull before starting new work so you build on top of the latest version.',
        },
        {
          term: 'git fetch',
          standsFor: 'Fetch = Download Remote Metadata Without Modifying Your Working Files',
          represents:
            'Checking what mail arrived on GitHub before opening or merging it into your files.',
          explanation:
            'git fetch is safe to run anytime; git pull = git fetch + git merge.',
        },
      ],
      mission: [
        'Download and merge the latest teammate commits from GitHub by typing git pull.',
      ],
      outcome:
        'You can safely sync remote updates from GitHub without losing work.',
      quiz: {
        question: 'Which command downloads new commits from GitHub AND immediately merges them into your current branch?',
        options: ['git pull', 'git init', 'git status'],
        correctIndex: 0,
        explanation: 'git pull combines git fetch and git merge into one step.',
      },
      hintFile: 'Terminal',
      hintCode: `git pull`,
    },
    {
      level: 'Stage 7 · Branching Safely',
      title: 'Creating & Switching Feature Branches',
      difficulty: 'Advanced',
      visualCaption:
        'Live Motion: git checkout -b feature-login creates a parallel timeline so main stays clean and bug-free.',
      objective:
        'Isolate new features or bug fixes on separate branches without risking the stable main branch.',
      concepts: [
        {
          term: 'main Branch vs Feature Branch',
          standsFor: 'Branch = Independent Line of Development',
          represents:
            'Think of main as your live production app, and a feature branch as a safe sandbox copy where you test new ideas.',
          explanation:
            'Professional teams never push experimental code straight to main; they create a branch like feature-login.',
        },
        {
          term: 'git checkout -b <name> / git switch -c <name>',
          standsFor: '-b / -c = Create a New Branch and Switch Into It Immediately',
          represents:
            'Stepping onto a side track to build a new feature safely.',
          explanation:
            'Run git branch to list all branches, and git checkout -b feature-login (or git switch -c feature-login) to create and switch.',
        },
      ],
      mission: [
        'Create and switch to a new branch named feature-login using git checkout -b feature-login (or git switch -c feature-login).',
      ],
      outcome:
        'You can create, list, and switch between Git branches safely.',
      quiz: {
        question: 'Why do developers create a new branch before building a new feature?',
        options: [
          'To keep the main branch stable while experimenting',
          'Because Git only allows 1 commit per branch',
          'To delete old commits',
        ],
        correctIndex: 0,
        explanation: 'Branches isolate work-in-progress code so main stays deployable and clean.',
      },
      hintFile: 'Terminal',
      hintCode: `git checkout -b feature-login`,
    },
    {
      level: 'Stage 8 · Collaboration & PRs',
      title: 'Merging Branches & Pull Requests',
      difficulty: 'Mastery',
      visualCaption:
        'Live Motion: Tested commits from feature-login merge cleanly back into main via git merge or a GitHub Pull Request.',
      objective:
        'Combine completed feature branches back into main and understand Pull Requests & merge conflicts.',
      concepts: [
        {
          term: 'git merge <branch>',
          standsFor: 'Merge = Combine Another Branch’s Commits Into Your Current Branch',
          represents:
            'Rejoining the side track back onto the main highway once your feature is tested and ready.',
          explanation:
            'Switch to main first (git checkout main), then run git merge feature-login to bring those changes into main.',
        },
        {
          term: 'Pull Request (PR) & Merge Conflicts',
          standsFor: 'PR = GitHub Code Review Proposal Before Merging',
          represents:
            'Asking teammates to review your branch on GitHub before merging into main. If two people edited the same line, Git marks a conflict for you to choose the right version.',
          explanation:
            'Push your branch, open a Pull Request on GitHub, get approval, and click Merge Pull Request.',
        },
      ],
      mission: [
        'Merge the tested feature-login branch into main by typing git merge feature-login.',
      ],
      outcome:
        'You can complete the full Git & GitHub workflow: init, add, commit, push, pull, branch, and merge.',
      quiz: {
        question: 'What is a Pull Request (PR) on GitHub?',
        options: [
          'A way to propose, review, and discuss branch changes before merging into main',
          'A command to uninstall Git',
          'A type of database table',
        ],
        correctIndex: 0,
        explanation: 'Pull Requests let teammates inspect diffs, leave comments, and approve code before merging.',
      },
      hintFile: 'Terminal',
      hintCode: `git merge feature-login`,
    },
    {
      level: 'Stage 9 · Inspecting Diffs',
      title: 'Reviewing Line-by-Line Changes with git diff',
      difficulty: 'Advanced',
      visualCaption:
        'Live Motion: git diff compares your edited Working Folder against the last commit, highlighting + additions and - removals.',
      objective:
        'Inspect exact line-by-line changes before staging or committing so bugs never slip into a commit.',
      concepts: [
        {
          term: 'git diff',
          standsFor: 'Difference Inspector = Shows Modified Lines Not Yet Staged',
          represents:
            'A before-and-after X-ray showing green (+) added lines and red (-) removed lines.',
          explanation:
            'Run git diff before git add . to double-check every edit you made.',
        },
      ],
      mission: ['Inspect your uncommitted edits in the terminal by typing git diff.'],
      outcome: 'You can review exact line changes before committing.',
      quiz: {
        question: 'Which command shows line-by-line edits in your working folder before staging?',
        options: ['git diff', 'git init', 'git clone'],
        correctIndex: 0,
        explanation: 'git diff compares working directory files against the index/last commit.',
      },
      hintFile: 'Terminal',
      hintCode: `git diff`,
    },
    {
      level: 'Stage 10 · Stashing & Undoing',
      title: 'Saving Work Temporarily with git stash',
      difficulty: 'Advanced',
      visualCaption:
        'Live Motion: git stash shelves unfinished edits cleanly; git stash pop restores them when you are ready.',
      objective:
        'Temporarily set aside unfinished changes to switch branches cleanly, or discard accidental edits with git restore.',
      concepts: [
        {
          term: 'git stash & git stash pop',
          standsFor: 'Stash = Temporary Shelf for Uncommitted Changes',
          represents:
            'Putting half-built Lego pieces in a drawer so you can fix an urgent bug on main, then taking them back out.',
          explanation:
            'Run git stash to clean your working tree, and git stash pop to bring those edits back.',
        },
        {
          term: 'git restore <file>',
          standsFor: 'Restore = Discard Unstaged Changes in a File',
          represents:
            'Reverting a file back to how it looked in the last commit.',
          explanation:
            'Use git restore app.js to undo unwanted edits in app.js.',
        },
      ],
      mission: ['Shelve your unfinished work cleanly by typing git stash.'],
      outcome: 'You can stash unfinished work and recover from mistakes safely.',
      quiz: {
        question: 'Which command temporarily saves uncommitted changes and cleans your working directory?',
        options: ['git stash', 'git push', 'git branch'],
        correctIndex: 0,
        explanation: 'git stash shelves dirty working tree changes onto a stack.',
      },
      hintFile: 'Terminal',
      hintCode: `git stash`,
    },
    {
      level: 'Stage 11 · Merge Conflicts',
      title: 'Resolving a Real Merge Conflict',
      difficulty: 'Mastery',
      visualCaption:
        'Live Motion: When two branches edit the same line, Git marks <<<<<<< HEAD vs >>>>>>> feature. Resolve it, git add ., and commit!',
      objective:
        'Understand why merge conflicts happen and complete the 3-step resolution: resolve markers → git add . → git commit -m "...".',
      concepts: [
        {
          term: 'Conflict Markers (<<<<<<<, =======, >>>>>>>)',
          standsFor: 'HEAD = Your Current Branch | Incoming = Branch Being Merged',
          represents:
            'Git pausing to ask a human: "Both branches edited line 4 — which version should we keep?"',
          explanation:
            'Remove the conflict markers (or click Accept Incoming/Both in your editor), then stage and commit.',
        },
      ],
      mission: [
        'Use the Conflict Resolver on the right to choose a clean resolution, then run git add . and git commit -m "Resolve conflict".',
      ],
      outcome: 'You can resolve Git merge conflicts calmly like a production engineer.',
      quiz: {
        question: 'After removing <<<<<<< / ======= / >>>>>>> conflict markers in a file, what must you run next?',
        options: ['git add . then git commit -m "..."', 'git init', 'git clone'],
        correctIndex: 0,
        explanation: 'Staging the resolved file with git add . marks the conflict resolved so you can commit.',
      },
      hintFile: 'Terminal',
      hintCode: `git commit -m "Resolve merge conflict"`,
    },
  ],
};

interface GitScenario {
  stageIdx: number;
  title: string;
  prompt: string;
  expectedHint: string;
  validate: (raw: string) => {
    ok: boolean;
    error?: string;
    output?: string[];
    patch?: Partial<{
      initialized: boolean;
      branch: string;
      staged: number;
      commits: number;
      pushed: boolean;
      pulled: boolean;
      merged: boolean;
    }>;
  };
}

const GIT_SCENARIOS: GitScenario[] = [
  {
    stageIdx: 0,
    title: 'Verify Git Installation',
    prompt: 'Check which version of Git is installed on your system.',
    expectedHint: 'git --version',
    validate: (raw) => {
      const cmd = raw.trim();
      if (cmd === 'git --version' || cmd === 'git -v') {
        return { ok: true, output: ['git version 2.47.1.windows.1'] };
      }
      if (/^git\s+version$/i.test(cmd)) {
        return { ok: false, error: `git: 'version' is not a git command. Did you mean 'git --version'?` };
      }
      if (/^git\s+--?ver/i.test(cmd)) {
        return { ok: false, error: `unknown option: ${cmd.split(/\s+/)[1]}. Use 'git --version'.` };
      }
      return { ok: false, error: `Scenario 1 expects 'git --version' to check your Git installation.` };
    },
  },
  {
    stageIdx: 1,
    title: 'Initialize a New Repository',
    prompt: 'You opened a new folder ~/futurelab-app. Initialize a Git repository here.',
    expectedHint: 'git init',
    validate: (raw) => {
      const cmd = raw.trim();
      if (cmd === 'git init') {
        return {
          ok: true,
          output: ['Initialized empty Git repository in ~/futurelab-app/.git/'],
          patch: { initialized: true },
        };
      }
      if (/^git\s+in/i.test(cmd)) {
        return { ok: false, error: `git: '${cmd.split(/\s+/)[1]}' is not a git command. Did you mean 'git init'?` };
      }
      return { ok: false, error: `Scenario 2 expects 'git init' to initialize the repository.` };
    },
  },
  {
    stageIdx: 2,
    title: 'Stage Modified Files',
    prompt: 'You created index.html and app.js. Stage all files for commit.',
    expectedHint: 'git add .',
    validate: (raw) => {
      const cmd = raw.trim();
      if (cmd === 'git add .' || cmd === 'git add --all' || cmd === 'git add -A') {
        return {
          ok: true,
          output: ['Staged 2 files: index.html, app.js (ready to commit)'],
          patch: { staged: 2 },
        };
      }
      if (cmd === 'git add') {
        return { ok: false, error: `Nothing specified, nothing added. Try 'git add .' to stage all files.` };
      }
      if (/^git\s+ad/i.test(cmd)) {
        return { ok: false, error: `git: '${cmd.split(/\s+/)[1]}' is not a git command. Did you mean 'git add .'?` };
      }
      return { ok: false, error: `Scenario 3 expects 'git add .' to stage your modified files.` };
    },
  },
  {
    stageIdx: 3,
    title: 'Save Your First Commit',
    prompt: 'Record a snapshot of your staged files with a commit message in quotes.',
    expectedHint: 'git commit -m "Initial commit"',
    validate: (raw) => {
      const cmd = raw.trim();
      const match = cmd.match(/^git\s+commit\s+-m\s+["'](.+?)["']$/);
      if (match && match[1].trim().length > 0) {
        return {
          ok: true,
          output: [`[main (root-commit) a1b2c3d] ${match[1].trim()}`, ' 2 files changed, 48 insertions(+)'],
          patch: { staged: 0, commits: 1 },
        };
      }
      if (/^git\s+commit\s*$/i.test(cmd)) {
        return { ok: false, error: `Aborting commit due to empty message. Use: git commit -m "Initial commit"` };
      }
      if (/^git\s+commit\s+-m\s*$/i.test(cmd)) {
        return { ok: false, error: `error: switch 'm' requires a value, e.g. git commit -m "Initial commit"` };
      }
      if (/^git\s+com/i.test(cmd)) {
        return { ok: false, error: `git: '${cmd.split(/\s+/)[1]}' is not a git command. Did you mean 'git commit -m "..."'?` };
      }
      return { ok: false, error: `Scenario 4 expects: git commit -m "your message"` };
    },
  },
  {
    stageIdx: 4,
    title: 'Push Commits to GitHub',
    prompt: 'Upload your local main branch commits to your GitHub remote (origin).',
    expectedHint: 'git push -u origin main',
    validate: (raw) => {
      const cmd = raw.trim();
      if (cmd === 'git push -u origin main' || cmd === 'git push origin main' || cmd === 'git push') {
        return {
          ok: true,
          output: [
            'Enumerating objects: 4, done.',
            'To https://github.com/futurelab/app.git',
            ' * [new branch]      main -> main',
            'branch \'main\' set up to track \'origin/main\'.',
          ],
          patch: { pushed: true },
        };
      }
      if (/^git\s+p[su]/i.test(cmd)) {
        return { ok: false, error: `git: '${cmd.split(/\s+/)[1]}' is not a git command. Did you mean 'git push -u origin main'?` };
      }
      return { ok: false, error: `Scenario 5 expects 'git push -u origin main' to upload to GitHub.` };
    },
  },
  {
    stageIdx: 5,
    title: 'Pull Teammate Updates',
    prompt: 'A teammate pushed a new README.md to GitHub. Pull those updates into your local repo.',
    expectedHint: 'git pull',
    validate: (raw) => {
      const cmd = raw.trim();
      if (cmd === 'git pull' || cmd === 'git pull origin main') {
        return {
          ok: true,
          output: ['Updating a1b2c3d..f9e8d7c', 'Fast-forward', ' README.md | 12 ++++++++++++'],
          patch: { pulled: true },
        };
      }
      if (/^git\s+pul/i.test(cmd)) {
        return { ok: false, error: `git: '${cmd.split(/\s+/)[1]}' is not a git command. Did you mean 'git pull'?` };
      }
      return { ok: false, error: `Scenario 6 expects 'git pull' (or 'git pull origin main').` };
    },
  },
  {
    stageIdx: 6,
    title: 'Create a Feature Branch',
    prompt: 'Create and switch to a new branch named "feature-login" without touching main.',
    expectedHint: 'git checkout -b feature-login',
    validate: (raw) => {
      const cmd = raw.trim();
      if (cmd === 'git checkout -b feature-login' || cmd === 'git switch -c feature-login') {
        return {
          ok: true,
          output: [`Switched to a new branch 'feature-login'`],
          patch: { branch: 'feature-login' },
        };
      }
      if (/^git\s+(checkout|switch)\s+feature-login$/i.test(cmd)) {
        return {
          ok: false,
          error: `error: pathspec 'feature-login' did not match any branch. Add -b (checkout -b) or -c (switch -c) to create it!`,
        };
      }
      return {
        ok: false,
        error: `Scenario 7 expects 'git checkout -b feature-login' or 'git switch -c feature-login'.`,
      };
    },
  },
  {
    stageIdx: 7,
    title: 'Merge Feature Branch',
    prompt: 'You are back on main and feature-login is approved. Merge feature-login into main.',
    expectedHint: 'git merge feature-login',
    validate: (raw) => {
      const cmd = raw.trim();
      if (cmd === 'git merge feature-login') {
        return {
          ok: true,
          output: [
            'Updating f9e8d7c..44c8a10',
            'Fast-forward',
            ' src/Login.jsx | 34 ++++++++++++++++++++++++++++++++++',
          ],
          patch: { branch: 'main', merged: true },
        };
      }
      if (/^git\s+mer/i.test(cmd)) {
        return { ok: false, error: `Did you mean 'git merge feature-login'? Check spelling and branch name.` };
      }
      return { ok: false, error: `Scenario 8 expects 'git merge feature-login'.` };
    },
  },
  {
    stageIdx: 8,
    title: 'Inspect Line Changes (git diff)',
    prompt: 'You edited src/App.jsx. Inspect your uncommitted line-by-line changes using git diff.',
    expectedHint: 'git diff',
    validate: (raw) => {
      const cmd = raw.trim();
      if (cmd === 'git diff' || cmd === 'git diff src/App.jsx') {
        return {
          ok: true,
          output: [
            'diff --git a/src/App.jsx b/src/App.jsx',
            '--- a/src/App.jsx',
            '+++ b/src/App.jsx',
            '@@ -1,3 +1,3 @@',
            '-  <h1>Welcome</h1>',
            '+  <h1>Welcome to FutureLab!</h1>',
          ],
        };
      }
      return { ok: false, error: `Scenario 9 expects 'git diff' to inspect your line changes.` };
    },
  },
  {
    stageIdx: 9,
    title: 'Stash Unfinished Work',
    prompt: 'Urgent bug on main! Temporarily shelve your uncommitted edits using git stash.',
    expectedHint: 'git stash',
    validate: (raw) => {
      const cmd = raw.trim();
      if (cmd === 'git stash' || cmd === 'git stash push') {
        return {
          ok: true,
          output: ['Saved working directory and index state WIP on main: a1b2c3d Initial commit'],
        };
      }
      return { ok: false, error: `Scenario 10 expects 'git stash' to shelve your uncommitted changes.` };
    },
  },
  {
    stageIdx: 10,
    title: 'Resolve Merge Conflict & Commit',
    prompt: 'Resolve the conflict in src/App.jsx (click a resolution button above), then run: git commit -m "Resolve conflict"',
    expectedHint: 'git commit -m "Resolve conflict"',
    validate: (raw) => {
      const cmd = raw.trim();
      const match = cmd.match(/^git\s+commit\s+-m\s+["'](.+?)["']$/);
      if (match && match[1].trim().length > 0) {
        return {
          ok: true,
          output: [`[main 9f8e7d6] ${match[1].trim()}`, ' 1 file changed, 2 insertions(+), 5 deletions(-)'],
          patch: { merged: true, commits: 2 },
        };
      }
      return {
        ok: false,
        error: `First resolve the conflict above, then run: git commit -m "Resolve conflict"`,
      };
    },
  },
];

const LearningMotionVisual: React.FC<{ track: 'mern' | 'react' | 'github'; stageIdx: number }> = ({
  track,
  stageIdx,
}) => {
  if (track === 'github') {
    if (stageIdx <= 3) {
      return (
        <svg viewBox="0 0 680 150" className="w-full h-36 rounded-xl bg-slate-950/90 border border-slate-800">
          <line x1="150" y1="75" x2="250" y2="75" stroke="#475569" strokeWidth="3" strokeDasharray="6 4" />
          <line x1="400" y1="75" x2="495" y2="75" stroke="#475569" strokeWidth="3" strokeDasharray="6 4" />
          <rect x="25" y="38" width="125" height="74" rx="12" fill="#0f172a" stroke="#f59e0b" strokeWidth="2" />
          <text x="87" y="68" textAnchor="middle" fill="#fcd34d" fontSize="11" fontWeight="bold">Working Folder</text>
          <text x="87" y="88" textAnchor="middle" fill="#94a3b8" fontSize="9.5">git status</text>
          <rect x="250" y="38" width="150" height="74" rx="12" fill="#0f172a" stroke="#38bdf8" strokeWidth="2" />
          <text x="325" y="68" textAnchor="middle" fill="#38bdf8" fontSize="11" fontWeight="bold">Staging Area</text>
          <text x="325" y="88" textAnchor="middle" fill="#94a3b8" fontSize="9.5">git add .</text>
          <rect x="495" y="38" width="160" height="74" rx="12" fill="#064e3b" stroke="#10b981" strokeWidth="2" />
          <text x="575" y="68" textAnchor="middle" fill="#6ee7b7" fontSize="11" fontWeight="bold">Local Repo (.git)</text>
          <text x="575" y="88" textAnchor="middle" fill="#a7f3d0" fontSize="9.5">git commit -m "..."</text>
          <circle r="6" fill="#38bdf8">
            <animateMotion dur="2.4s" repeatCount="indefinite" path="M 150 75 L 495 75" />
          </circle>
        </svg>
      );
    }
    if (stageIdx <= 5) {
      return (
        <svg viewBox="0 0 680 150" className="w-full h-36 rounded-xl bg-slate-950/90 border border-slate-800">
          <path d="M 190 58 L 490 58" stroke="#10b981" strokeWidth="3" strokeDasharray="6 4" />
          <path d="M 490 96 L 190 96" stroke="#38bdf8" strokeWidth="3" strokeDasharray="6 4" />
          <rect x="35" y="34" width="155" height="82" rx="14" fill="#0f172a" stroke="#6366f1" strokeWidth="2" />
          <text x="112" y="68" textAnchor="middle" fill="#fff" fontSize="12" fontWeight="bold">Your Laptop</text>
          <text x="112" y="88" textAnchor="middle" fill="#a5b4fc" fontSize="9.5">Local main branch</text>
          <rect x="490" y="34" width="155" height="82" rx="14" fill="#0f172a" stroke="#10b981" strokeWidth="2" />
          <text x="567" y="68" textAnchor="middle" fill="#6ee7b7" fontSize="12" fontWeight="bold">GitHub Cloud</text>
          <text x="567" y="88" textAnchor="middle" fill="#a7f3d0" fontSize="9.5">origin / main</text>
          <text x="340" y="45" textAnchor="middle" fill="#6ee7b7" fontSize="10" fontWeight="bold">git push -u origin main →</text>
          <text x="340" y="118" textAnchor="middle" fill="#38bdf8" fontSize="10" fontWeight="bold">← git pull</text>
          <circle r="5.5" fill="#10b981">
            <animateMotion dur="2s" repeatCount="indefinite" path="M 190 58 L 490 58" />
          </circle>
          <circle r="5.5" fill="#38bdf8">
            <animateMotion dur="2s" begin="1s" repeatCount="indefinite" path="M 490 96 L 190 96" />
          </circle>
        </svg>
      );
    }
    return (
      <svg viewBox="0 0 680 150" className="w-full h-36 rounded-xl bg-slate-950/90 border border-slate-800">
        <line x1="60" y1="50" x2="620" y2="50" stroke="#10b981" strokeWidth="3.5" />
        <path d="M 180 50 Q 220 105 270 105 L 430 105 Q 480 105 520 50" fill="none" stroke="#818cf8" strokeWidth="3" strokeDasharray="6 3" />
        <circle cx="100" cy="50" r="8" fill="#10b981" />
        <circle cx="180" cy="50" r="8" fill="#10b981" />
        <circle cx="300" cy="105" r="8" fill="#818cf8" />
        <circle cx="400" cy="105" r="8" fill="#818cf8" />
        <circle cx="520" cy="50" r="9" fill="#f59e0b" />
        <text x="100" y="30" textAnchor="middle" fill="#6ee7b7" fontSize="10" fontWeight="bold">main</text>
        <text x="350" y="132" textAnchor="middle" fill="#a5b4fc" fontSize="10" fontWeight="bold">feature-login (git checkout -b)</text>
        <text x="545" y="30" textAnchor="middle" fill="#fcd34d" fontSize="10" fontWeight="bold">git merge / PR</text>
        <circle r="5" fill="#fcd34d">
          <animateMotion dur="2.6s" repeatCount="indefinite" path="M 180 50 Q 220 105 270 105 L 430 105 Q 480 105 520 50" />
        </circle>
      </svg>
    );
  }

  const mernMap = [0, 0, 1, 1, 2, 2, 4, 3];
  const reactMap = [4, 5, 5, 6, 5, 6, 4, 7];
  const visualId = track === 'mern' ? mernMap[stageIdx] ?? 0 : reactMap[stageIdx] ?? 4;

  if (visualId === 0) {
    return (
      <svg viewBox="0 0 680 150" className="w-full h-36 rounded-xl bg-slate-950/90 border border-slate-800">
        <line x1="115" y1="62" x2="215" y2="62" stroke="#334155" strokeWidth="3" strokeDasharray="6 4" />
        <line x1="335" y1="62" x2="425" y2="62" stroke="#334155" strokeWidth="3" strokeDasharray="6 4" />
        <line x1="545" y1="62" x2="585" y2="62" stroke="#334155" strokeWidth="3" strokeDasharray="6 4" />
        <path d="M 590 95 Q 340 138 75 95" fill="none" stroke="#10b981" strokeWidth="2.5" strokeDasharray="5 4" opacity="0.6" />

        <rect x="20" y="34" width="95" height="56" rx="12" fill="#0f172a" stroke="#38bdf8" strokeWidth="2" />
        <text x="67" y="58" textAnchor="middle" fill="#e2e8f0" fontSize="11" fontWeight="bold">Client</text>
        <text x="67" y="75" textAnchor="middle" fill="#38bdf8" fontSize="9">{stageIdx === 1 ? 'params / body' : 'GET /api/hello'}</text>

        <rect x="215" y="34" width="120" height="56" rx="12" fill="#0f172a" stroke="#818cf8" strokeWidth="2" />
        <text x="275" y="57" textAnchor="middle" fill="#e2e8f0" fontSize="11" fontWeight="bold">http :3000</text>
        <text x="275" y="74" textAnchor="middle" fill="#a5b4fc" fontSize="9">express.json()</text>

        <rect x="425" y="34" width="120" height="56" rx="12" fill="#0f172a" stroke="#f59e0b" strokeWidth="2" />
        <text x="485" y="57" textAnchor="middle" fill="#e2e8f0" fontSize="11" fontWeight="bold">{stageIdx === 1 ? 'req.params' : 'app.get()'}</text>
        <text x="485" y="74" textAnchor="middle" fill="#fcd34d" fontSize="9">Route Handler</text>

        <rect x="585" y="34" width="78" height="56" rx="12" fill="#064e3b" stroke="#10b981" strokeWidth="2" />
        <text x="624" y="58" textAnchor="middle" fill="#6ee7b7" fontSize="11" fontWeight="bold">{stageIdx === 1 ? '201' : '200 OK'}</text>
        <text x="624" y="74" textAnchor="middle" fill="#a7f3d0" fontSize="9">JSON</text>

        <circle r="6" fill="#38bdf8">
          <animateMotion dur="2.4s" repeatCount="indefinite" path="M 115 62 L 585 62" />
        </circle>
        <circle r="5.5" fill="#10b981">
          <animateMotion dur="2.4s" begin="1.2s" repeatCount="indefinite" path="M 590 95 Q 340 138 75 95" />
        </circle>
        <text x="340" y="136" textAnchor="middle" fill="#6ee7b7" fontSize="10" fontWeight="bold">
          res.json(&#123; ok: true &#125;)
        </text>
      </svg>
    );
  }

  if (visualId === 1) {
    return (
      <svg viewBox="0 0 680 150" className="w-full h-36 rounded-xl bg-slate-950/90 border border-slate-800">
        <line x1="210" y1="75" x2="430" y2="75" stroke="#475569" strokeWidth="3" strokeDasharray="6 4" />
        <rect x="40" y="35" width="170" height="80" rx="14" fill="#0f172a" stroke="#6366f1" strokeWidth="2" />
        <text x="125" y="62" textAnchor="middle" fill="#fff" fontSize="12" fontWeight="bold">server.js</text>
        <text x="125" y="80" textAnchor="middle" fill="#a5b4fc" fontSize="9.5">{stageIdx === 3 ? 'app.use(requestLogger)' : 'require("./routes/students")'}</text>
        <text x="125" y="96" textAnchor="middle" fill="#38bdf8" fontSize="9.5">{stageIdx === 3 ? 'next() → route' : 'app.use("/api/students", ...)'}</text>

        <rect x="430" y="35" width="210" height="80" rx="14" fill="#0f172a" stroke="#10b981" strokeWidth="2" />
        <text x="535" y="62" textAnchor="middle" fill="#fff" fontSize="12" fontWeight="bold">{stageIdx === 3 ? 'middleware/logger.js' : 'routes/students.js'}</text>
        <text x="535" y="80" textAnchor="middle" fill="#6ee7b7" fontSize="9.5">{stageIdx === 3 ? '(req, res, next) => ...' : 'const router = express.Router()'}</text>
        <text x="535" y="96" textAnchor="middle" fill="#fcd34d" fontSize="9.5">module.exports</text>

        <circle r="6" fill="#10b981">
          <animateMotion dur="2s" repeatCount="indefinite" path="M 430 75 L 210 75" />
        </circle>
        <text x="320" y="60" textAnchor="middle" fill="#6ee7b7" fontSize="10" fontWeight="bold">
          module.exports ⇄ require()
        </text>
      </svg>
    );
  }

  if (visualId === 2) {
    return (
      <svg viewBox="0 0 680 150" className="w-full h-36 rounded-xl bg-slate-950/90 border border-slate-800">
        <line x1="170" y1="75" x2="290" y2="75" stroke="#475569" strokeWidth="3" strokeDasharray="5 4" />
        <line x1="415" y1="75" x2="500" y2="75" stroke="#475569" strokeWidth="3" strokeDasharray="5 4" />

        <rect x="30" y="42" width="140" height="66" rx="12" fill="#0f172a" stroke="#f59e0b" strokeWidth="2" />
        <text x="100" y="68" textAnchor="middle" fill="#fff" fontSize="11" fontWeight="bold">Express Route</text>
        <text x="100" y="86" textAnchor="middle" fill="#fcd34d" fontSize="9.5">{stageIdx === 4 ? 'POST / GET' : 'PATCH / DELETE /:id'}</text>

        <rect x="290" y="42" width="125" height="66" rx="12" fill="#0f172a" stroke="#a855f7" strokeWidth="2" />
        <text x="352" y="68" textAnchor="middle" fill="#e9d5ff" fontSize="11" fontWeight="bold">{stageIdx === 4 ? 'async / await' : 'ObjectId()'}</text>
        <text x="352" y="86" textAnchor="middle" fill="#c084fc" fontSize="9">{stageIdx === 4 ? 'insertOne / find' : '_id Converter'}</text>

        <rect x="500" y="28" width="150" height="94" rx="16" fill="#064e3b" stroke="#10b981" strokeWidth="2" />
        <text x="575" y="54" textAnchor="middle" fill="#6ee7b7" fontSize="11.5" fontWeight="bold">MongoDB</text>
        <rect x="518" y="64" width="114" height="20" rx="5" fill="#022c22" stroke="#34d399" strokeWidth="1" />
        <text x="575" y="78" textAnchor="middle" fill="#a7f3d0" fontSize="9">&#123; _id, name, xp &#125;</text>
        <rect x="518" y="90" width="114" height="20" rx="5" fill="#022c22" stroke="#34d399" strokeWidth="1" opacity="0.7" />
        <text x="575" y="104" textAnchor="middle" fill="#a7f3d0" fontSize="9">students collection</text>

        <circle r="6" fill="#f59e0b">
          <animateMotion dur="2.2s" repeatCount="indefinite" path="M 170 75 L 500 75" />
        </circle>
      </svg>
    );
  }

  if (visualId === 3) {
    return (
      <svg viewBox="0 0 680 150" className="w-full h-36 rounded-xl bg-slate-950/90 border border-slate-800">
        <rect x="30" y="28" width="270" height="94" rx="12" fill="#0f172a" stroke="#38bdf8" strokeWidth="2" />
        <text x="165" y="52" textAnchor="middle" fill="#38bdf8" fontSize="11" fontWeight="bold">Endpoint Tester</text>
        <rect x="50" y="66" width="54" height="24" rx="6" fill="#065f46" />
        <text x="77" y="82" textAnchor="middle" fill="#6ee7b7" fontSize="10" fontWeight="bold">200</text>
        <rect x="112" y="66" width="54" height="24" rx="6" fill="#065f46" />
        <text x="139" y="82" textAnchor="middle" fill="#6ee7b7" fontSize="10" fontWeight="bold">201</text>
        <rect x="174" y="66" width="54" height="24" rx="6" fill="#78350f" />
        <text x="201" y="82" textAnchor="middle" fill="#fcd34d" fontSize="10" fontWeight="bold">404</text>
        <rect x="236" y="66" width="50" height="24" rx="6" fill="#7f1d1d" />
        <text x="261" y="82" textAnchor="middle" fill="#fca5a5" fontSize="10" fontWeight="bold">500</text>

        <rect x="360" y="28" width="290" height="94" rx="12" fill="#0f172a" stroke="#f43f5e" strokeWidth="2" />
        <text x="505" y="52" textAnchor="middle" fill="#fda4af" fontSize="11" fontWeight="bold">Error Tracker + Jump to Line</text>
        <rect x="380" y="64" width="250" height="18" rx="4" fill="#1e293b" />
        <rect x="380" y="88" width="250" height="18" rx="4" fill="#881337" opacity="0.8">
          <animate attributeName="opacity" values="0.35;0.95;0.35" dur="1.5s" repeatCount="indefinite" />
        </rect>
        <text x="505" y="100" textAnchor="middle" fill="#fecdd3" fontSize="9.5" fontWeight="bold">
          Line 22 → Jump to Line → Fix Bug
        </text>
      </svg>
    );
  }

  if (visualId === 4) {
    return (
      <svg viewBox="0 0 680 150" className="w-full h-36 rounded-xl bg-slate-950/90 border border-slate-800">
        <line x1="270" y1="75" x2="395" y2="75" stroke="#475569" strokeWidth="3" strokeDasharray="6 4" />
        <rect x="30" y="28" width="240" height="94" rx="12" fill="#0f172a" stroke="#38bdf8" strokeWidth="2" />
        <text x="150" y="54" textAnchor="middle" fill="#38bdf8" fontSize="11" fontWeight="bold">
          {track === 'mern' ? 'fetch("/api/students")' : 'JSX + Tailwind Classes'}
        </text>
        <text x="150" y="75" textAnchor="middle" fill="#e2e8f0" fontSize="9.5" fontFamily="monospace">
          {track === 'mern' ? 'useEffect(() => load())' : '<h1 className="text-sky-400">'}
        </text>
        <text x="150" y="94" textAnchor="middle" fill="#a7f3d0" fontSize="9.5" fontFamily="monospace">
          {track === 'mern' ? 'setStudents(data)' : 'Hello FutureLab!</h1>'}
        </text>

        <rect x="395" y="28" width="255" height="94" rx="12" fill="#0f172a" stroke="#10b981" strokeWidth="2" />
        <text x="522" y="55" textAnchor="middle" fill="#6ee7b7" fontSize="10" fontWeight="bold">LIVE BROWSER UI</text>
        <rect x="425" y="66" width="195" height="40" rx="8" fill="#1e293b" stroke="#38bdf8" strokeWidth="1.5" />
        <text x="522" y="90" textAnchor="middle" fill="#38bdf8" fontSize="13" fontWeight="bold">
          {track === 'mern' ? 'Live MERN Data!' : 'Hello FutureLab!'}
        </text>

        <circle r="6" fill="#38bdf8">
          <animateMotion dur="1.8s" repeatCount="indefinite" path="M 270 75 L 395 75" />
        </circle>
      </svg>
    );
  }

  if (visualId === 5) {
    return (
      <svg viewBox="0 0 680 150" className="w-full h-36 rounded-xl bg-slate-950/90 border border-slate-800">
        <path d="M 140 50 L 340 50 L 540 50 L 540 110 L 140 110 Z" fill="none" stroke="#334155" strokeWidth="2.5" strokeDasharray="6 4" />
        <rect x="55" y="26" width="150" height="46" rx="10" fill="#0f172a" stroke="#38bdf8" strokeWidth="2" />
        <text x="130" y="53" textAnchor="middle" fill="#e2e8f0" fontSize="11" fontWeight="bold">1. Trigger / Mount</text>

        <rect x="265" y="26" width="150" height="46" rx="10" fill="#0f172a" stroke="#a855f7" strokeWidth="2" />
        <text x="340" y="53" textAnchor="middle" fill="#e9d5ff" fontSize="11" fontWeight="bold">2. Update State</text>

        <rect x="475" y="26" width="150" height="46" rx="10" fill="#064e3b" stroke="#10b981" strokeWidth="2" />
        <text x="550" y="53" textAnchor="middle" fill="#6ee7b7" fontSize="11" fontWeight="bold">3. Auto Re-render</text>

        <text x="340" y="132" textAnchor="middle" fill="#94a3b8" fontSize="10" fontWeight="bold">
          State Loop: UI updates immediately without refreshing the page
        </text>
        <circle r="6" fill="#a855f7">
          <animateMotion dur="2.8s" repeatCount="indefinite" path="M 140 50 L 540 50 L 540 110 L 140 110 Z" />
        </circle>
      </svg>
    );
  }

  if (visualId === 6) {
    return (
      <svg viewBox="0 0 680 150" className="w-full h-36 rounded-xl bg-slate-950/90 border border-slate-800">
        <line x1="340" y1="62" x2="130" y2="96" stroke="#475569" strokeWidth="2.5" strokeDasharray="5 4" />
        <line x1="340" y1="62" x2="340" y2="96" stroke="#475569" strokeWidth="2.5" strokeDasharray="5 4" />
        <line x1="340" y1="62" x2="550" y2="96" stroke="#475569" strokeWidth="2.5" strokeDasharray="5 4" />

        <rect x="240" y="16" width="200" height="46" rx="12" fill="#0f172a" stroke="#6366f1" strokeWidth="2" />
        <text x="340" y="43" textAnchor="middle" fill="#fff" fontSize="11.5" fontWeight="bold">App.jsx (Parent)</text>

        <rect x="55" y="96" width="150" height="38" rx="19" fill="#064e3b" stroke="#10b981" strokeWidth="2" />
        <text x="130" y="119" textAnchor="middle" fill="#6ee7b7" fontSize="10.5" fontWeight="bold">&lt;Badge label="JS" /&gt;</text>

        <rect x="265" y="96" width="150" height="38" rx="19" fill="#064e3b" stroke="#10b981" strokeWidth="2" />
        <text x="340" y="119" textAnchor="middle" fill="#6ee7b7" fontSize="10.5" fontWeight="bold">&lt;Badge label="AI" /&gt;</text>

        <rect x="475" y="96" width="150" height="38" rx="19" fill="#064e3b" stroke="#10b981" strokeWidth="2" />
        <text x="550" y="119" textAnchor="middle" fill="#6ee7b7" fontSize="10.5" fontWeight="bold">&lt;Badge label="CSS" /&gt;</text>

        <circle r="5" fill="#818cf8">
          <animateMotion dur="1.8s" repeatCount="indefinite" path="M 340 62 L 130 96" />
        </circle>
        <circle r="5" fill="#818cf8">
          <animateMotion dur="1.8s" begin="0.3s" repeatCount="indefinite" path="M 340 62 L 340 96" />
        </circle>
        <circle r="5" fill="#818cf8">
          <animateMotion dur="1.8s" begin="0.6s" repeatCount="indefinite" path="M 340 62 L 550 96" />
        </circle>
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 680 150" className="w-full h-36 rounded-xl bg-slate-950/90 border border-slate-800">
      <rect x="45" y="20" width="160" height="110" rx="14" fill="#0f172a" stroke="#38bdf8" strokeWidth="2" />
      <text x="125" y="38" textAnchor="middle" fill="#38bdf8" fontSize="10" fontWeight="bold">Mobile (grid-cols-1)</text>
      <rect x="65" y="48" width="120" height="32" rx="6" fill="#1e293b" stroke="#64748b" />
      <rect x="65" y="88" width="120" height="32" rx="6" fill="#1e293b" stroke="#64748b" />

      <text x="260" y="80" textAnchor="middle" fill="#fcd34d" fontSize="13" fontWeight="bold">→ md: →</text>

      <rect x="315" y="20" width="320" height="110" rx="14" fill="#0f172a" stroke="#10b981" strokeWidth="2" />
      <text x="475" y="38" textAnchor="middle" fill="#6ee7b7" fontSize="10" fontWeight="bold">Desktop (md:grid-cols-2)</text>
      <rect x="335" y="52" width="132" height="60" rx="8" fill="#1e293b" stroke="#10b981" strokeWidth="1.5">
        <animate attributeName="opacity" values="0.6;1;0.6" dur="2s" repeatCount="indefinite" />
      </rect>
      <rect x="483" y="52" width="132" height="60" rx="8" fill="#1e293b" stroke="#10b981" strokeWidth="1.5">
        <animate attributeName="opacity" values="0.6;1;0.6" dur="2s" begin="0.5s" repeatCount="indefinite" />
      </rect>
    </svg>
  );
};

interface PresetTemplate {
  id: string;
  label: string;
  entryServer: string;
  defaultFile: string;
  defaultRight: RightPaneTab;
  files: VirtualFile[];
}

const PRESETS: PresetTemplate[] = [
  {
    id: 'modular-express-http',
    label: 'Express + http (Multi-File)',
    entryServer: 'server.js',
    defaultFile: 'server.js',
    defaultRight: 'api',
    files: [
      {
        path: 'server.js',
        content: `const http = require('http');
const express = require('express');
const studentRoutes = require('./routes/students');
const { requestLogger } = require('./middleware/logger');

const app = express();
app.use(express.json());
app.use(requestLogger);

// Health endpoint
app.get('/api/health', (req, res) => {
  res.json({ ok: true, server: 'FutureLab HTTP + Express', time: new Date().toISOString() });
});

// Mount modular router imported from ./routes/students.js
app.use('/api/students', studentRoutes);

const server = http.createServer(app);
server.listen(3000, () => {
  console.log('HTTP + Express server listening on port 3000');
});
`,
      },
      {
        path: 'routes/students.js',
        content: `const express = require('express');
const { formatStudent, validateStudentInput } = require('../utils/helpers');

const router = express.Router();

router.get('/', async (req, res) => {
  const rows = await db.collection('students').find({});
  res.json(rows.map(formatStudent));
});

router.get('/:id', async (req, res) => {
  const student = await db.collection('students').findOne({ _id: req.params.id });
  if (!student) {
    return res.status(404).json({ error: 'Student not found' });
  }
  res.json(formatStudent(student));
});

router.post('/', async (req, res) => {
  const check = validateStudentInput(req.body);
  if (!check.valid) {
    return res.status(400).json({ error: check.message });
  }
  const created = await db.collection('students').insertOne({
    name: req.body.name.trim(),
    grade: req.body.grade || 'SSS 3',
    track: req.body.track || 'Full-Stack MERN',
    xp: 100,
    badges: ['Express', 'HTTP'],
    active: true,
  });
  res.status(201).json(formatStudent(created.document));
});

module.exports = router;
`,
      },
      {
        path: 'utils/helpers.js',
        content: `// Helper functions exported and imported across files
function formatStudent(doc) {
  return {
    id: doc._id,
    name: doc.name,
    grade: doc.grade,
    track: doc.track,
    xp: doc.xp,
    level: Math.floor((doc.xp || 0) / 100) + 1,
  };
}

function validateStudentInput(body) {
  if (!body || typeof body.name !== 'string' || !body.name.trim()) {
    return { valid: false, message: 'name is required (non-empty string)' };
  }
  return { valid: true };
}

module.exports = { formatStudent, validateStudentInput };
`,
      },
      {
        path: 'middleware/logger.js',
        content: `function requestLogger(req, res, next) {
  console.log('[' + req.method + '] ' + req.path);
  next();
}

module.exports = { requestLogger };
`,
      },
      {
        path: 'rawHttpServer.js',
        content: `// Pure Node.js http module example (select as Entry File to test!)
const http = require('http');
const { formatStudent } = require('./utils/helpers');

const server = http.createServer(async (req, res) => {
  if (req.method === 'GET' && req.path === '/api/ping') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify({ pong: true, via: 'raw http.createServer' }));
  }

  if (req.method === 'GET' && req.path === '/api/students') {
    const list = await db.collection('students').find({});
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify(list.map(formatStudent)));
  }

  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: 'Route not found on raw HTTP server' }));
});

server.listen(4000, () => {
  console.log('Raw HTTP server listening on port 4000');
});
`,
      },
      {
        path: 'App.jsx',
        content: `function App() {
  const [students, setStudents] = React.useState([]);
  const [name, setName] = React.useState('');
  const [error, setError] = React.useState('');

  const load = async () => {
    const res = await fetch('/api/students');
    const data = await res.json();
    setStudents(Array.isArray(data) ? data : []);
  };

  React.useEffect(() => { load(); }, []);

  const add = async (e) => {
    e.preventDefault();
    setError('');
    const res = await fetch('/api/students', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, grade: 'SSS 3' }),
    });
    const out = await res.json();
    if (!res.ok) return setError(out.error || 'Error');
    setName('');
    load();
  };

  return (
    <div style={{ fontFamily: 'system-ui, sans-serif', padding: 18, color: '#e2e8f0' }}>
      <h2 style={{ margin: '0 0 6px', fontSize: 18, fontWeight: 900, color: '#38bdf8' }}>
        Modular Express + HTTP + MongoDB
      </h2>
      <form onSubmit={add} style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="New student name..." style={{ flex: 1, padding: '8px 12px', borderRadius: 10, border: '1px solid #334155', background: '#0f172a', color: '#fff' }} />
        <button type="submit" style={{ padding: '8px 14px', borderRadius: 10, border: 'none', background: '#10b981', color: '#022c22', fontWeight: 800, cursor: 'pointer' }}>POST /api/students</button>
      </form>
      {error ? <div style={{ color: '#fb7185', fontSize: 12, marginBottom: 8 }}>{error}</div> : null}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {students.map((s) => (
          <div key={s.id || s._id} style={{ padding: '10px 12px', borderRadius: 12, background: '#1e293b', border: '1px solid #334155', display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ fontWeight: 800 }}>{s.name}</span>
            <span style={{ color: '#34d399', fontSize: 12, fontWeight: 800 }}>LVL {s.level || 1} • {s.xp} XP</span>
          </div>
        ))}
      </div>
    </div>
  );
}
`,
      },
      {
        path: 'queries.mongodb.js',
        content: `// MongoDB Shell Scratchpad
const highXP = await db.students.find({ xp: { $gte: 200 } });
console.log('Students >= 200 XP:', highXP);
`,
      },
    ],
  },
  {
    id: 'mern-crud',
    label: 'Full-Stack MERN App',
    entryServer: 'server.js',
    defaultFile: 'App.jsx',
    defaultRight: 'preview',
    files: [
      {
        path: 'server.js',
        content: `const http = require('http');
const express = require('express');
const app = express();
app.use(express.json());

app.get('/api/students', async (req, res) => {
  const students = await db.collection('students').find({});
  res.json(students);
});

app.post('/api/students', async (req, res) => {
  const { name, grade, track } = req.body;
  if (!name || !name.trim()) {
    return res.status(400).json({ error: 'Student name is required' });
  }
  const result = await db.collection('students').insertOne({
    name: name.trim(),
    grade: grade || 'SSS 3',
    track: track || 'Full-Stack MERN',
    xp: 100,
    badges: ['MongoDB'],
    active: true,
  });
  res.status(201).json(result.document);
});

app.patch('/api/students/:id/xp', async (req, res) => {
  const updated = await db.collection('students').updateOne(
    { _id: req.params.id },
    { $inc: { xp: 25 } }
  );
  if (!updated.matchedCount) {
    return res.status(404).json({ error: 'Student not found' });
  }
  res.json(updated.document);
});

app.delete('/api/students/:id', async (req, res) => {
  const out = await db.collection('students').deleteOne({ _id: req.params.id });
  res.json(out);
});

http.createServer(app).listen(3000, () => console.log('MERN server ready on :3000'));
`,
      },
      {
        path: 'App.jsx',
        content: `function App() {
  const [students, setStudents] = React.useState([]);
  const [name, setName] = React.useState('');
  const [track, setTrack] = React.useState('Full-Stack MERN');
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState('');

  const loadStudents = async () => {
    setLoading(true);
    const res = await fetch('/api/students');
    const data = await res.json();
    setStudents(Array.isArray(data) ? data : []);
    setLoading(false);
  };

  React.useEffect(() => {
    loadStudents();
  }, []);

  const addStudent = async (e) => {
    e.preventDefault();
    setError('');
    const res = await fetch('/api/students', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, track, grade: 'SSS 3' }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || 'Could not add student');
      return;
    }
    setName('');
    loadStudents();
  };

  const awardXP = async (id) => {
    await fetch('/api/students/' + id + '/xp', { method: 'PATCH' });
    loadStudents();
  };

  const removeStudent = async (id) => {
    await fetch('/api/students/' + id, { method: 'DELETE' });
    loadStudents();
  };

  return (
    <div style={{ fontFamily: 'system-ui, sans-serif', padding: 18, color: '#e2e8f0' }}>
      <h2 style={{ margin: '0 0 4px', fontSize: 20, fontWeight: 900, color: '#34d399' }}>
        FutureLab MERN Roster
      </h2>
      <p style={{ margin: '0 0 14px', fontSize: 12, color: '#94a3b8' }}>
        React UI → Express API → MongoDB Collection
      </p>

      <form onSubmit={addStudent} style={{ display: 'flex', gap: 8, marginBottom: 14, flexWrap: 'wrap' }}>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Student name..."
          style={{ flex: 1, minWidth: 140, padding: '8px 12px', borderRadius: 10, border: '1px solid #334155', background: '#0f172a', color: '#fff', fontSize: 13 }}
        />
        <select
          value={track}
          onChange={(e) => setTrack(e.target.value)}
          style={{ padding: '8px 10px', borderRadius: 10, border: '1px solid #334155', background: '#0f172a', color: '#fff', fontSize: 13 }}
        >
          <option value="Full-Stack MERN">Full-Stack MERN</option>
          <option value="AI & Python">AI &amp; Python</option>
          <option value="Robotics">Robotics</option>
        </select>
        <button
          type="submit"
          style={{ padding: '8px 14px', borderRadius: 10, border: 'none', background: '#10b981', color: '#022c22', fontWeight: 800, fontSize: 13, cursor: 'pointer' }}
        >
          + Save to DB
        </button>
      </form>

      {error ? <div style={{ color: '#fb7185', fontSize: 12, marginBottom: 10 }}>{error}</div> : null}
      {loading ? <div style={{ fontSize: 13, color: '#94a3b8' }}>Loading from MongoDB...</div> : null}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {students.map((s) => (
          <div key={s._id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 12px', borderRadius: 12, background: '#1e293b', border: '1px solid #334155' }}>
            <div>
              <div style={{ fontWeight: 800, fontSize: 14, color: '#fff' }}>{s.name}</div>
              <div style={{ fontSize: 11, color: '#94a3b8' }}>{s.grade} • {s.track}</div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ padding: '4px 8px', borderRadius: 8, background: '#064e3b', color: '#6ee7b7', fontSize: 12, fontWeight: 800 }}>
                {s.xp} XP
              </span>
              <button onClick={() => awardXP(s._id)} style={{ padding: '5px 9px', borderRadius: 8, border: 'none', background: '#4f46e5', color: '#fff', fontSize: 11, fontWeight: 700, cursor: 'pointer' }}>
                +25 XP
              </button>
              <button onClick={() => removeStudent(s._id)} style={{ padding: '5px 9px', borderRadius: 8, border: 'none', background: '#be123c', color: '#fff', fontSize: 11, fontWeight: 700, cursor: 'pointer' }}>
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
`,
      },
      {
        path: 'queries.mongodb.js',
        content: `// MongoDB Aggregation & Query Lab
const byGrade = await db.students.aggregate([
  { $group: { _id: "$grade", totalXP: { $sum: "$xp" }, count: { $count: {} } } },
  { $sort: { totalXP: -1 } }
]);
console.log("XP Summary by Grade:", byGrade);
`,
      },
    ],
  },
  {
    id: 'mongo-crud',
    label: 'MongoDB CRUD Lab',
    entryServer: 'server.js',
    defaultFile: 'queries.mongodb.js',
    defaultRight: 'database',
    files: [
      {
        path: 'queries.mongodb.js',
        content: `// MongoDB CRUD Operators
const inserted = await db.collection('courses').insertOne({
  title: 'Next.js & MongoDB Atlas',
  level: 'SSS 3',
  modules: 8,
  xpReward: 200,
});
console.log("Inserted ID:", inserted.insertedId);

const advanced = await db.collection('courses').find({ xpReward: { $gte: 130 } });
console.log("Advanced courses:", advanced);

const upd = await db.collection('students').updateOne(
  { name: 'David Okafor' },
  { $inc: { xp: 50 } }
);
console.log("Updated David:", upd.document);
`,
      },
      {
        path: 'server.js',
        content: `const express = require('express');
const app = express();
app.get('/api/courses', async (req, res) => res.json(await db.collection('courses').find({})));
`,
      },
      {
        path: 'App.jsx',
        content: `function App() {
  return <div style={{ padding: 20, color: '#e2e8f0' }}>Run queries.mongodb.js and inspect the MongoDB Collections tab!</div>;
}
`,
      },
    ],
  },
];

class PreviewBoundary extends React.Component<
  { children: React.ReactNode },
  { err: string | null }
> {
  constructor(props: any) {
    super(props);
    this.state = { err: null };
  }
  static getDerivedStateFromError(error: Error) {
    return { err: error.message };
  }
  render() {
    if (this.state.err) {
      return (
        <div className="p-4 m-4 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-200 text-xs font-mono">
          <div className="font-black uppercase tracking-wider mb-1 text-rose-400">React Runtime Error</div>
          {this.state.err}
        </div>
      );
    }
    return this.props.children;
  }
}

interface FullStackSandboxProps {
  onBack?: () => void;
}

const FullStackSandbox: React.FC<FullStackSandboxProps> = ({ onBack }) => {
  const [dbState, setDbState] = useState<DBState>(() => loadSandboxDB());
  const dbRef = useRef<DBState>(dbState);

  const commitDB = useCallback((next: DBState) => {
    dbRef.current = next;
    setDbState(next);
    saveSandboxDB(next);
  }, []);

  const [startMode, setStartMode] = useState<'chooser' | 'clean' | 'seed' | 'react' | 'react-clean' | 'github' | 'js' | 'auth' | 'dsa' | 'uiclone' | 'ailab'>('chooser');
  const [chooserStep, setChooserStep] = useState<'track' | 'mode'>('track');
  const [selectedTrack, setSelectedTrack] = useState<'mern' | 'react'>('mern');
  const [learnTrackOverride, setLearnTrackOverride] = useState<'mern' | 'react' | 'github' | null>(null);

  // Interactive Git & GitHub Practice Terminal State
  const [gitStageIdx, setGitStageIdx] = useState(0);
  const [gitScenarioIdx, setGitScenarioIdx] = useState(0);
  const [gitInput, setGitInput] = useState('');
  const [gitCmdHistory, setGitCmdHistory] = useState<string[]>([]);
  const [gitHistPos, setGitHistPos] = useState<number>(-1);
  const [gitTermLines, setGitTermLines] = useState<{ kind: 'cmd' | 'out' | 'err' | 'ok'; text: string }[]>([
    { kind: 'out', text: 'FutureLab Git & GitHub Interactive Terminal v1.0' },
    { kind: 'out', text: 'Type the command for Scenario 1 below, or type "help" / "clear".' },
  ]);
  const [gitRepoState, setGitRepoState] = useState(() =>
    loadScopedJson('git_repo', {
      initialized: false,
      branch: 'main',
      staged: 0,
      commits: 0,
      pushed: false,
      pulled: false,
      merged: false,
    })
  );
  const [gitCompleted, setGitCompleted] = useState<Record<number, boolean>>(() =>
    loadScopedJson('git_completed', {})
  );
  const [conflictResolved, setConflictResolved] = useState(false);
  const [gitVirtualFiles, setGitVirtualFiles] = useState<Record<string, string>>({
    'index.html': '<!doctype html><html><body><h1>FutureLab</h1></body></html>',
    'app.js': 'console.log("Hello FutureLab");',
    'README.md': '# FutureLab App\nStarter repository.',
  });
  const gitTermEndRef = useRef<HTMLDivElement | null>(null);
  const [presetId, setPresetId] = useState<string>(PRESETS[0].id);
  const [files, setFiles] = useState<VirtualFile[]>(() =>
    loadScopedJson<VirtualFile[]>('sandbox_files', [{ path: 'server.js', content: '' }])
  );
  const [activePath, setActivePath] = useState<string>('server.js');
  const [entryServer, setEntryServer] = useState<string>('server.js');
  const [rightTab, setRightTab] = useState<RightPaneTab>('api');
  const [viewportMode, setViewportMode] = useState<'desktop' | 'mobile'>('desktop');
  const [customCss, setCustomCss] = useState<string>('');

  const [showNewFileInput, setShowNewFileInput] = useState(false);
  const [newFileName, setNewFileName] = useState('');
  const [showLearnModal, setShowLearnModal] = useState(false);
  const [learnStageIndex, setLearnStageIndex] = useState(0);
  const [completedLearnStages, setCompletedLearnStages] = useState<Record<string, boolean>>(() =>
    loadScopedJson('learn_stages', {})
  );
  const [passedChallenges, setPassedChallenges] = useState<Record<string, boolean>>(() =>
    loadScopedJson('sandbox_challenges', {})
  );
  const [challengeOutput, setChallengeOutput] = useState<{ id: string; pass: boolean; detail: string } | null>(null);
  const [showLearnExample, setShowLearnExample] = useState(false);
  const [learnQuizAnswer, setLearnQuizAnswer] = useState<number | null>(null);

  const [logs, setLogs] = useState<{ ts: string; text: string; kind: 'info' | 'err' | 'api' }[]>([]);
  const [errors, setErrors] = useState<TrackedError[]>([]);
  const [registeredRoutes, setRegisteredRoutes] = useState<{ method: string; pattern: string }[]>([]);

  const [PreviewComponent, setPreviewComponent] = useState<React.FC | null>(null);
  const [previewKey, setPreviewKey] = useState(0);
  const [selectedCollection, setSelectedCollection] = useState<string>('students');

  // REST API Endpoint Tester
  const [apiMethod, setApiMethod] = useState<'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE'>('GET');
  const [apiPath, setApiPath] = useState<string>('/api/students');
  const [apiHeaders, setApiHeaders] = useState<string>('{\n  "Content-Type": "application/json",\n  "Authorization": "Bearer futurelab-demo-token"\n}');
  const [apiBody, setApiBody] = useState<string>('{\n  "name": "Zainab Musa",\n  "grade": "SSS 3",\n  "track": "Full-Stack MERN"\n}');
  const [apiHistory, setApiHistory] = useState<{ method: string; path: string; status: number; ms: number; body?: string }[]>([]);
  const [apiResponse, setApiResponse] = useState<{ status: number; data: any; headers?: Record<string, string>; ms?: number } | null>(null);

  useEffect(() => {
    saveScopedJson('git_repo', gitRepoState);
  }, [gitRepoState]);

  useEffect(() => {
    saveScopedJson('git_completed', gitCompleted);
  }, [gitCompleted]);

  useEffect(() => {
    saveScopedJson('learn_stages', completedLearnStages);
  }, [completedLearnStages]);

  useEffect(() => {
    saveScopedJson('sandbox_challenges', passedChallenges);
  }, [passedChallenges]);

  useEffect(() => {
    if (startMode !== 'chooser') {
      saveScopedJson('sandbox_files', files);
    }
  }, [files, startMode]);

  const expressRef = useRef<SandboxExpressApp>(new SandboxExpressApp());
  const editorRef = useRef<any>(null);
  const learnBodyRef = useRef<HTMLDivElement | null>(null);

  const handleEditorMount: OnMount = (editor) => {
    editorRef.current = editor;
  };

  const pushLog = useCallback((text: string, kind: 'info' | 'err' | 'api' = 'info') => {
    const ts = new Date().toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
    setLogs((prev) => [...prev.slice(-80), { ts, text, kind }]);
  }, []);

  const jumpToError = (err: TrackedError) => {
    const target = files.find((f) => f.path === err.file);
    if (target) {
      setActivePath(target.path);
      setTimeout(() => {
        if (editorRef.current && err.line) {
          editorRef.current.revealLineInCenter(err.line);
          editorRef.current.setPosition({ lineNumber: err.line, column: err.column || 1 });
          editorRef.current.focus();
        }
      }, 60);
    }
  };

  const compileAndRunServer = useCallback(
    (currentFiles: VirtualFile[] = files, targetEntry: string = entryServer): SandboxExpressApp | null => {
      const result = executeServerProject(currentFiles, targetEntry, () => dbRef.current, commitDB, pushLog);
      expressRef.current = result.app;
      setRegisteredRoutes(result.app.getAllRoutes().map((r) => ({ method: r.method, pattern: r.pattern })));

      if (result.error) {
        setErrors([result.error]);
        pushLog(
          `[${result.error.phase.toUpperCase()} ERROR] ${result.error.file}${result.error.line ? `:${result.error.line}` : ''
          } — ${result.error.message}`,
          'err'
        );
        setRightTab('errors');
        toast.error(`Error in ${result.error.file}${result.error.line ? `:${result.error.line}` : ''}`);
        return null;
      }

      setErrors([]);
      return result.app;
    },
    [commitDB, entryServer, files, pushLog]
  );

  const runProject = useCallback(() => {
    const isReactOnly = startMode === 'react' || startMode === 'react-clean';
    const app = isReactOnly
      ? expressRef.current
      : compileAndRunServer(files, entryServer);
    if (!app && !isReactOnly) return;

    const cssText = files
      .filter((f) => f.path.endsWith('.css'))
      .map((f) => f.content.replace(/@tailwind\s+[^;]+;/g, ''))
      .join('\n');
    setCustomCss(cssText);

    const appJsxFile =
      files.find((f) => f.path === 'src/App.jsx') ||
      files.find((f) => f.path === 'App.jsx');
    if (appJsxFile) {
      const sandboxFetch = async (input: string, init?: RequestInit) => {
        const method = (init?.method || 'GET').toUpperCase();
        let parsedBody: any = {};
        if (init?.body && typeof init.body === 'string') {
          try {
            parsedBody = JSON.parse(init.body);
          } catch {
            parsedBody = init.body;
          }
        }
        const res = await app.dispatch(method, input, parsedBody);
        pushLog(`${method} ${input} → HTTP ${res.status}`, res.error ? 'err' : 'api');
        if (res.error) {
          setErrors((prev) => [res.error!, ...prev.slice(0, 19)]);
        }
        return {
          ok: res.status >= 200 && res.status < 300,
          status: res.status,
          json: async () => res.data,
          text: async () => (typeof res.data === 'string' ? res.data : JSON.stringify(res.data)),
        };
      };

      const available = files.map((f) => f.path);
      const reactCache: Record<string, { exports: any }> = {};
      const resolveReact = (fromPath: string, spec: string): string | null => {
        const fromDir = fromPath.includes('/') ? fromPath.slice(0, fromPath.lastIndexOf('/')) : '';
        const rawParts = (fromDir ? `${fromDir}/${spec}` : spec).split('/');
        const out: string[] = [];
        for (const part of rawParts) {
          if (!part || part === '.') continue;
          if (part === '..') out.pop();
          else out.push(part);
        }
        const base = out.join('/');
        for (const c of [base, `${base}.jsx`, `${base}.js`, `${base}/index.jsx`, `${base}/index.js`]) {
          if (available.includes(c)) return c;
        }
        return null;
      };

      const prepReact = (code: string) =>
        code
          .replace(/^\s*import\s+([A-Za-z_$][\w$]*)\s*,\s*\{([^}]+)\}\s+from\s+['"]react['"]\s*;?\s*$/gm, (_, _d, n) => `const { ${n.replace(/\s+as\s+/g, ': ')} } = React;`)
          .replace(/^\s*import\s+\{([^}]+)\}\s+from\s+['"]react['"]\s*;?\s*$/gm, (_, n) => `const { ${n.replace(/\s+as\s+/g, ': ')} } = React;`)
          .replace(/^\s*import\s+React\s+from\s+['"]react['"]\s*;?\s*$/gm, '')
          .replace(/^\s*import\s+([A-Za-z_$][\w$]*)\s+from\s+['"]([^'"]+)['"]\s*;?\s*$/gm, (_, def, mod) => `const ${def} = (function(m){ return m && m.default ? m.default : m; })(require('${mod}'));`)
          .replace(/^\s*import\s+\{([^}]+)\}\s+from\s+['"]([^'"]+)['"]\s*;?\s*$/gm, (_, n, mod) => `const { ${n.replace(/\s+as\s+/g, ': ')} } = require('${mod}');`)
          .replace(/^\s*import\s+['"]([^'"]+)['"]\s*;?\s*$/gm, '')
          .replace(/^\s*export\s+default\s+/gm, 'module.exports.default = ')
          .replace(/^\s*export\s+(async\s+)?function\s+([A-Za-z_$][\w$]*)/gm, (_, a, n) => `exports.${n} = ${a || ''}function ${n}`)
          .replace(/^\s*export\s+(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=/gm, (_, n) => `const ${n} = exports.${n} =`);

      const loadReactMod = (targetPath: string): any => {
        if (reactCache[targetPath]) return reactCache[targetPath].exports;
        const vf = files.find((f) => f.path === targetPath);
        if (!vf) throw Object.assign(new Error(`Module not found: '${targetPath}'`), { __sandboxFile: appJsxFile.path });
        const mod = { exports: {} as any };
        reactCache[targetPath] = mod;
        const localReq = (spec: string) => {
          if (spec === 'react') return React;
          if (spec.startsWith('./') || spec.startsWith('../')) {
            const resolved = resolveReact(targetPath, spec);
            if (!resolved) throw Object.assign(new Error(`Cannot find '${spec}' from '${targetPath}'`), { __sandboxFile: targetPath });
            return loadReactMod(resolved);
          }
          throw Object.assign(new Error(`Unknown package '${spec}'`), { __sandboxFile: targetPath });
        };
        const transpiled = transpileJSX(prepReact(vf.content));
        const fn = new Function(
          'React',
          'fetch',
          'require',
          'module',
          'exports',
          `${transpiled}\nif (typeof App !== 'undefined' && !module.exports.default) module.exports.default = App;\n//# sourceURL=__SANDBOX_FILE__${targetPath}`
        );
        fn(React, sandboxFetch, localReq, mod, mod.exports);
        return mod.exports;
      };

      try {
        const exported = loadReactMod(appJsxFile.path);
        const Comp = exported?.default || exported?.App || (typeof exported === 'function' ? exported : null);
        if (typeof Comp === 'function') {
          setErrors([]);
          setPreviewComponent(() => Comp);
          setPreviewKey((k) => k + 1);
        }
      } catch (err: any) {
        const tracked = parseErrorLocation(err, appJsxFile.path, 'compile');
        setErrors([tracked]);
        pushLog(`${tracked.file}:${tracked.line ?? '?'} — ${tracked.message}`, 'err');
        setRightTab('errors');
      }
    }

    toast.success(
      isReactOnly
        ? 'React + Tailwind app compiled!'
        : `Running ${entryServer} (${app.getAllRoutes().length} routes)`
    );
  }, [compileAndRunServer, entryServer, files, pushLog, startMode]);

  const runMongoScript = useCallback(async () => {
    const activeFile = files.find((f) => f.path === activePath);
    if (!activeFile) return;
    const db = createSandboxDB(() => dbRef.current, commitDB);
    const sandboxConsole = {
      log: (...args: any[]) =>
        pushLog(args.map((a) => (typeof a === 'object' ? JSON.stringify(a, null, 2) : String(a))).join(' '), 'info'),
      error: (...args: any[]) =>
        pushLog(args.map((a) => (typeof a === 'object' ? JSON.stringify(a) : String(a))).join(' '), 'err'),
    };
    try {
      const AsyncFn = Object.getPrototypeOf(async function () { }).constructor;
      const fn = new AsyncFn('db', 'console', `${activeFile.content}\n//# sourceURL=__SANDBOX_FILE__${activeFile.path}`);
      await fn(db, sandboxConsole);
      toast.success(`Executed ${activeFile.path}`);
    } catch (err: any) {
      const tracked = parseErrorLocation(err, activeFile.path, 'runtime');
      setErrors((prev) => [tracked, ...prev.slice(0, 19)]);
      pushLog(`${activeFile.path}:${tracked.line ?? '?'} — ${tracked.message}`, 'err');
      setRightTab('errors');
    }
  }, [activePath, commitDB, files, pushLog]);

  const sendApiRequest = async (overrideMethod?: string, overridePath?: string) => {
    const app = compileAndRunServer(files, entryServer);
    if (!app) return;

    const method = (overrideMethod || apiMethod).toUpperCase();
    const path = overridePath || apiPath;
    let body: any = {};
    if (method === 'POST' || method === 'PATCH' || method === 'PUT') {
      try {
        body = JSON.parse(apiBody || '{}');
      } catch (e: any) {
        toast.error('Invalid JSON in request body');
        return;
      }
    }
    let parsedHeaders: Record<string, string> = {};
    try {
      parsedHeaders = JSON.parse(apiHeaders || '{}');
    } catch {
      toast.error('Invalid JSON in request headers');
      return;
    }

    const t0 = performance.now();
    const res = await app.dispatch(method, path, body, parsedHeaders);
    const ms = Math.max(1, Math.round(performance.now() - t0));
    setApiResponse({ status: res.status, data: res.data, headers: res.headers, ms });
    setApiHistory((prev) => [
      { method, path, status: res.status, ms, body: typeof body === 'object' ? JSON.stringify(body) : String(body) },
      ...prev.slice(0, 7),
    ]);
    pushLog(`API Tester: ${method} ${path} → HTTP ${res.status} (${ms}ms)`, res.error ? 'err' : 'api');
    if (res.error) {
      setErrors((prev) => [res.error!, ...prev.slice(0, 19)]);
    }
  };

  const runSandboxChallenge = async (challengeId: string) => {
    const isReactOnly = startMode === 'react' || startMode === 'react-clean';
    if (!isReactOnly) {
      const app = compileAndRunServer(files, entryServer);
      if (!app) {
        setChallengeOutput({ id: challengeId, pass: false, detail: 'Fix compile errors in your server first.' });
        return;
      }
      if (challengeId === 'mern-health') {
        const res = await app.dispatch('GET', '/api/health', {});
        const pass = res.status === 200 && res.data && (res.data.ok === true || typeof res.data === 'object');
        setChallengeOutput({
          id: challengeId,
          pass,
          detail: pass ? 'GET /api/health returned HTTP 200 JSON!' : `Expected HTTP 200 JSON from /api/health, got HTTP ${res.status}`,
        });
        if (pass) {
          setPassedChallenges((p) => ({ ...p, [challengeId]: true }));
          reportAdvanceCodingActivity({ dedupeKey: challengeId, title: 'MERN Challenge: Health Endpoint', category: 'MERN Stack', points: 25 });
        }
        return;
      }
      if (challengeId === 'mern-crud') {
        const postRes = await app.dispatch('POST', '/api/students', { name: 'Challenge Tester', grade: 'SSS 3' });
        const listRes = await app.dispatch('GET', '/api/students', {});
        const createdId = postRes.data?._id || postRes.data?.id;
        const delRes = createdId ? await app.dispatch('DELETE', `/api/students/${createdId}`, {}) : { status: 404 };
        const pass =
          (postRes.status === 200 || postRes.status === 201) &&
          listRes.status === 200 &&
          Array.isArray(listRes.data) &&
          delRes.status === 200;
        setChallengeOutput({
          id: challengeId,
          pass,
          detail: pass
            ? 'POST (201) → GET (200) → DELETE (200) full MongoDB CRUD roundtrip passed!'
            : `CRUD check failed: POST=${postRes.status}, GET=${listRes.status}, DELETE=${delRes.status}`,
        });
        if (pass) {
          setPassedChallenges((p) => ({ ...p, [challengeId]: true }));
          reportAdvanceCodingActivity({ dedupeKey: challengeId, title: 'MERN Challenge: Full CRUD', category: 'MERN Stack', points: 35 });
        }
        return;
      }
    } else {
      const appFile = files.find((f) => f.path === 'src/App.jsx' || f.path === 'App.jsx')?.content || '';
      if (challengeId === 'react-state') {
        const pass = /useState\s*\(/.test(appFile) && /(onClick|onChange)\s*=/.test(appFile);
        setChallengeOutput({
          id: challengeId,
          pass,
          detail: pass
            ? 'useState() hook + interactive event handler (onClick/onChange) verified!'
            : 'Use useState(...) and an onClick or onChange handler in src/App.jsx.',
        });
        if (pass) {
          setPassedChallenges((p) => ({ ...p, [challengeId]: true }));
          reportAdvanceCodingActivity({ dedupeKey: challengeId, title: 'React Challenge: Interactive State', category: 'React', points: 25 });
        }
        return;
      }
      if (challengeId === 'react-responsive') {
        const pass = /(sm:|md:|lg:)/.test(appFile) && /\.map\s*\(/.test(appFile);
        setChallengeOutput({
          id: challengeId,
          pass,
          detail: pass
            ? 'Responsive Tailwind breakpoint (sm:/md:/lg:) + dynamic .map() list verified!'
            : 'Add a dynamic .map(...) list and a responsive class (sm:, md:, or lg:) in src/App.jsx.',
        });
        if (pass) {
          setPassedChallenges((p) => ({ ...p, [challengeId]: true }));
          reportAdvanceCodingActivity({ dedupeKey: challengeId, title: 'React Challenge: Responsive List', category: 'React', points: 35 });
        }
      }
    }
  };

  const startReactClean = () => {
    const reactCleanFiles: VirtualFile[] = [
      {
        path: 'src/App.jsx',
        content: `import React from 'react';

export default function App() {
  return (
    <div className="min-h-full p-6 bg-slate-950 text-white">
      <h1 className="text-2xl font-bold text-sky-400">Hello React + Tailwind!</h1>
    </div>
  );
}
`,
      },
      {
        path: 'src/index.css',
        content: `@tailwind base;\n@tailwind components;\n@tailwind utilities;\n`,
      },
      {
        path: 'index.html',
        content: `<!doctype html>\n<html lang="en">\n  <head>\n    <meta charset="UTF-8" />\n    <meta name="viewport" content="width=device-width, initial-scale=1.0" />\n    <title>React + Tailwind App</title>\n    <script src="/tailwindcss.js"></script>\n  </head>\n  <body>\n    <div id="root"></div>\n  </body>\n</html>\n`,
      },
      {
        path: 'package.json',
        content: `{\n  "name": "my-react-app",\n  "private": true,\n  "version": "1.0.0",\n  "type": "module",\n  "dependencies": {\n    "react": "^19.0.0",\n    "react-dom": "^19.0.0"\n  },\n  "devDependencies": {\n    "tailwindcss": "^3.4.0",\n    "vite": "^6.0.0"\n  }\n}\n`,
      },
    ];
    commitDB({});
    setPresetId('react-clean');
    setFiles(reactCleanFiles);
    setEntryServer('src/App.jsx');
    setActivePath('src/App.jsx');
    setRightTab('preview');
    setLogs([]);
    setErrors([]);
    setRegisteredRoutes([]);
    setApiResponse(null);
    setStartMode('react-clean');
    setTimeout(() => {
      const runBtn = document.getElementById('fl-sandbox-run-btn');
      if (runBtn) runBtn.click();
    }, 40);
  };

  const startReactTailwind = () => {
    const reactStarterFiles: VirtualFile[] = [
      {
        path: 'src/App.jsx',
        content: `import React, { useState } from 'react';
import WelcomeCard from './components/WelcomeCard.jsx';

export default function App() {
  const [count, setCount] = useState(0);

  return (
    <div className="min-h-full bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 text-white p-6 flex flex-col items-center justify-center gap-6">
      <WelcomeCard title="FutureLab React + Tailwind" count={count} />
      <div className="flex items-center gap-3">
        <button
          onClick={() => setCount((c) => c + 1)}
          className="px-5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-sm shadow-lg shadow-sky-500/25 transition active:scale-95"
        >
          Clicked {count} {count === 1 ? 'time' : 'times'}
        </button>
        <button
          onClick={() => setCount(0)}
          className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-sm border border-slate-700 transition"
        >
          Reset
        </button>
      </div>
    </div>
  );
}
`,
      },
      {
        path: 'src/components/WelcomeCard.jsx',
        content: `import React from 'react';

export default function WelcomeCard({ title, count }) {
  return (
    <div className="max-w-md w-full rounded-2xl bg-white/5 border border-white/10 backdrop-blur-md p-6 text-center shadow-2xl">
      <span className="inline-block px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-extrabold uppercase tracking-wider mb-3">
        Tailwind CSS Ready
      </span>
      <h1 className="text-2xl font-black tracking-tight text-white">{title}</h1>
      <p className="text-slate-300 text-sm mt-2 leading-relaxed">
        Edit <code className="text-sky-300 font-mono">src/App.jsx</code> or create components in{' '}
        <code className="text-emerald-300 font-mono">src/components/</code>.
      </p>
      <div className="mt-4 text-xs text-slate-400">
        Live prop check: <span className="text-amber-300 font-bold">{count}</span>
      </div>
    </div>
  );
}
`,
      },
      {
        path: 'src/index.css',
        content: `@tailwind base;\n@tailwind components;\n@tailwind utilities;\n`,
      },
      {
        path: 'index.html',
        content: `<!doctype html>\n<html lang="en">\n  <head>\n    <meta charset="UTF-8" />\n    <meta name="viewport" content="width=device-width, initial-scale=1.0" />\n    <title>React + Tailwind App</title>\n    <script src="/tailwindcss.js"></script>\n  </head>\n  <body>\n    <div id="root"></div>\n  </body>\n</html>\n`,
      },
      {
        path: 'package.json',
        content: `{\n  "name": "futurelab-react-tailwind",\n  "private": true,\n  "version": "1.0.0",\n  "type": "module",\n  "dependencies": {\n    "react": "^19.0.0",\n    "react-dom": "^19.0.0"\n  },\n  "devDependencies": {\n    "tailwindcss": "^3.4.0",\n    "vite": "^6.0.0"\n  }\n}\n`,
      },
    ];
    commitDB({});
    setPresetId('react-tailwind');
    setFiles(reactStarterFiles);
    setEntryServer('src/App.jsx');
    setActivePath('src/App.jsx');
    setRightTab('preview');
    setLogs([]);
    setErrors([]);
    setRegisteredRoutes([]);
    setApiResponse(null);
    setStartMode('react');
  };

  const startCleanWorkspace = () => {
    const blankFiles: VirtualFile[] = [{ path: 'server.js', content: '' }];
    commitDB({});
    setPresetId('clean');
    setFiles(blankFiles);
    setEntryServer('server.js');
    setActivePath('server.js');
    setRightTab('api');
    setLogs([]);
    setErrors([]);
    setRegisteredRoutes([]);
    setPreviewComponent(null);
    setApiResponse(null);
    setStartMode('clean');
  };

  const startWithSeed = (preset: PresetTemplate = PRESETS[0]) => {
    const freshDB = JSON.parse(JSON.stringify(DEFAULT_SEED_DB));
    commitDB(freshDB);
    setPresetId(preset.id);
    setFiles(preset.files);
    setEntryServer(preset.entryServer);
    setActivePath(preset.defaultFile);
    setRightTab(preset.defaultRight);
    setLogs([]);
    setErrors([]);
    setApiResponse(null);
    setStartMode('seed');
    setTimeout(() => {
      compileAndRunServer(preset.files, preset.entryServer);
    }, 30);
  };

  const applyPreset = (p: PresetTemplate) => {
    if (startMode !== 'seed') return;
    setPresetId(p.id);
    setFiles(p.files);
    setEntryServer(p.entryServer);
    setActivePath(p.defaultFile);
    setRightTab(p.defaultRight);
    setLogs([]);
    setErrors([]);
    setApiResponse(null);
    setTimeout(() => {
      compileAndRunServer(p.files, p.entryServer);
    }, 30);
  };

  const handleCreateFile = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newFileName.trim().replace(/^\/+/, '');
    if (!clean) return;
    if (files.some((f) => f.path === clean)) {
      toast.error(`File "${clean}" already exists`);
      return;
    }
    const starter = startMode === 'clean' ? '' : clean.endsWith('.jsx')
      ? `function App() {\n  return <div style={{ padding: 16, color: '#fff' }}>New component: ${clean}</div>;\n}\n`
      : clean.includes('routes/')
        ? `const express = require('express');\nconst router = express.Router();\n\nrouter.get('/', (req, res) => {\n  res.json({ message: 'Hello from ${clean}' });\n});\n\nmodule.exports = router;\n`
        : `// ${clean}\nmodule.exports = {};\n`;

    setFiles((prev) => [...prev, { path: clean, content: starter }]);
    setActivePath(clean);
    setNewFileName('');
    setShowNewFileInput(false);
    toast.success(`Created ${clean}`);
  };

  const handleDeleteFile = (pathToDelete: string) => {
    if (files.length <= 1) return;
    const next = files.filter((f) => f.path !== pathToDelete);
    setFiles(next);
    if (activePath === pathToDelete) setActivePath(next[0].path);
    if (entryServer === pathToDelete) setEntryServer(next[0].path);
    toast.success(`Deleted ${pathToDelete}`);
  };

  const resetDatabase = () => {
    if (startMode === 'clean') {
      commitDB({});
      toast.success('MongoDB sandbox cleared (Clean mode)');
      return;
    }
    const fresh = JSON.parse(JSON.stringify(DEFAULT_SEED_DB));
    commitDB(fresh);
    toast.success('MongoDB sandbox reset to initial seed data');
  };

  const activeFile = files.find((f) => f.path === activePath) || files[0];
  const isMongoScript = activeFile.path.endsWith('.mongodb.js');
  const collections = Object.keys(dbState);
  const currentDocs = dbState[selectedCollection] || [];
  const serverEntryCandidates = files.filter((f) => f.path.endsWith('.js') && !f.path.endsWith('.mongodb.js'));

  if (startMode === 'chooser') {
    return (
      <div className="relative flex flex-col justify-between min-h-[calc(100vh-8rem)] bg-[#080B12] text-slate-100 rounded-2xl border border-white/10 overflow-hidden shadow-2xl">
        {/* Subtle technical dot-grid backdrop */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.06)_1px,transparent_1px)] [background-size:20px_20px] opacity-60"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-56 bg-gradient-to-b from-indigo-500/[0.07] via-transparent to-transparent"
        />

        {/* Top Studio Navigation Bar */}
        <header className="relative z-10 flex items-center justify-between px-6 sm:px-10 py-4 border-b border-white/10 bg-[#07090F]/80 backdrop-blur-md">
          <div className="flex items-center gap-3">
            {chooserStep === 'mode' ? (
              <button
                type="button"
                onClick={() => setChooserStep('track')}
                className="px-3 py-1.5 rounded-lg border border-white/10 bg-white/[0.03] hover:bg-white/[0.08] text-xs font-mono text-slate-300 transition"
              >
                ← Tracks
              </button>
            ) : onBack ? (
              <button
                onClick={onBack}
                className="px-3 py-1.5 rounded-lg border border-white/10 bg-white/[0.03] hover:bg-white/[0.08] text-xs font-mono text-slate-300 transition"
              >
                ← Dashboard
              </button>
            ) : null}
            <div className="flex items-center gap-2 text-[11px] font-mono text-slate-400">
              <span className="text-slate-500">FUTURELAB</span>
              <span className="text-slate-700">/</span>
              <span className="text-white font-semibold tracking-wide">ADVANCE CODING</span>
              {chooserStep === 'mode' && (
                <>
                  <span className="text-slate-700">/</span>
                  <span className="text-emerald-400 uppercase">{selectedTrack}</span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.18em] text-emerald-400">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span>8 Workspaces Ready</span>
          </div>
        </header>

        {/* Main Studio Body */}
        <main className="relative z-10 flex-1 flex flex-col justify-center px-6 sm:px-10 py-10 max-w-6xl w-full mx-auto">
          {chooserStep === 'track' ? (
            <div className="space-y-8">
              {/* Editorial Left-Aligned Header */}
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-white/10 pb-6">
                <div className="space-y-2 max-w-2xl">
                  <div className="text-[11px] font-mono uppercase tracking-[0.22em] text-indigo-400">
                    Development Environments
                  </div>
                  <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
                    Choose a workspace to build.
                  </h1>
                  <p className="text-sm text-slate-400 leading-relaxed">
                    Launch an isolated full-stack sandbox, practice core JavaScript with automated tests, or master Git in an interactive terminal.
                  </p>
                </div>
                <div className="text-[11px] font-mono text-slate-500 shrink-0">
                  SELECT TRACK [01–08]
                </div>
              </div>

              {/* 2x2 Hairline Bento Matrix */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-px bg-white/10 rounded-2xl overflow-hidden border border-white/10 shadow-2xl">
                {/* 01: MERN Stack */}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedTrack('mern');
                    setChooserStep('mode');
                  }}
                  className="group relative text-left p-7 bg-[#0B0F19] hover:bg-[#0F1524] transition-colors flex flex-col justify-between gap-6"
                >
                  <span className="absolute top-0 inset-x-0 h-0.5 bg-emerald-400 scale-x-0 group-hover:scale-x-100 origin-left transition-transform duration-300" />
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="w-10 h-10 rounded-lg border border-emerald-500/30 bg-emerald-500/10 flex items-center justify-center text-emerald-400">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4m0 5c0 2.21-3.582 4-8 4s-8-1.79-8-4" />
                        </svg>
                      </div>
                      <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-slate-500">
                        01 · Full-Stack
                      </span>
                    </div>
                    <div>
                      <h2 className="text-xl font-bold text-white group-hover:text-emerald-300 transition-colors">
                        MERN Stack
                      </h2>
                      <p className="text-sm text-slate-300 mt-1.5 leading-relaxed">
                        Multi-file Express, Node HTTP, MongoDB collections, and React with a built-in REST endpoint tester and line-level error tracker.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-white/[0.06] text-[11px] font-mono">
                    <span className="text-slate-500">Express · MongoDB · React</span>
                    <span className="text-emerald-400 group-hover:translate-x-1 transition-transform">
                      Configure →
                    </span>
                  </div>
                </button>

                {/* 02: React + Tailwind */}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedTrack('react');
                    setChooserStep('mode');
                  }}
                  className="group relative text-left p-7 bg-[#0B0F19] hover:bg-[#0F1524] transition-colors flex flex-col justify-between gap-6"
                >
                  <span className="absolute top-0 inset-x-0 h-0.5 bg-sky-400 scale-x-0 group-hover:scale-x-100 origin-left transition-transform duration-300" />
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="w-10 h-10 rounded-lg border border-sky-500/30 bg-sky-500/10 flex items-center justify-center text-sky-400">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM4 13a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zM16 13a1 1 0 011-1h2a1 1 0 011 1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-6z" />
                        </svg>
                      </div>
                      <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-slate-500">
                        02 · Frontend UI
                      </span>
                    </div>
                    <div>
                      <h2 className="text-xl font-bold text-white group-hover:text-sky-300 transition-colors">
                        React + Tailwind CSS
                      </h2>
                      <p className="text-sm text-slate-300 mt-1.5 leading-relaxed">
                        Component workspace with package.json, index.html, Tailwind utility styling, and instant desktop/mobile responsive preview.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-white/[0.06] text-[11px] font-mono">
                    <span className="text-slate-500">JSX · Tailwind · Responsive</span>
                    <span className="text-sky-400 group-hover:translate-x-1 transition-transform">
                      Configure →
                    </span>
                  </div>
                </button>

                {/* 03: JS Coding */}
                <button
                  type="button"
                  onClick={() => setStartMode('js')}
                  className="group relative text-left p-7 bg-[#0B0F19] hover:bg-[#0F1524] transition-colors flex flex-col justify-between gap-6"
                >
                  <span className="absolute top-0 inset-x-0 h-0.5 bg-amber-400 scale-x-0 group-hover:scale-x-100 origin-left transition-transform duration-300" />
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="w-10 h-10 rounded-lg border border-amber-500/30 bg-amber-500/10 flex items-center justify-center font-mono text-xs font-black text-amber-300">
                        JS
                      </div>
                      <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-slate-500">
                        03 · Language Mastery
                      </span>
                    </div>
                    <div>
                      <h2 className="text-xl font-bold text-white group-hover:text-amber-300 transition-colors">
                        JavaScript Coding Studio
                      </h2>
                      <p className="text-sm text-slate-300 mt-1.5 leading-relaxed">
                        Structured lessons, knowledge quizzes, and live unit tests covering Variables, Data Types &amp; Methods, Functions, OOP Classes, and Async JS.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-white/[0.06] text-[11px] font-mono">
                    <span className="text-slate-500">12 Stages · Quizzes · Unit Tests</span>
                    <span className="text-amber-400 group-hover:translate-x-1 transition-transform">
                      Launch Studio →
                    </span>
                  </div>
                </button>

                {/* 04: Git & GitHub */}
                <button
                  type="button"
                  onClick={() => setStartMode('github')}
                  className="group relative text-left p-7 bg-[#0B0F19] hover:bg-[#0F1524] transition-colors flex flex-col justify-between gap-6"
                >
                  <span className="absolute top-0 inset-x-0 h-0.5 bg-purple-400 scale-x-0 group-hover:scale-x-100 origin-left transition-transform duration-300" />
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="w-10 h-10 rounded-lg border border-purple-500/30 bg-purple-500/10 flex items-center justify-center text-purple-300">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M7 7a2 2 0 100-4 2 2 0 000 4zm0 0v10m0 0a2 2 0 100 4 2 2 0 000-4zm10-6a2 2 0 100-4 2 2 0 000 4zm0 0v2a3 3 0 01-3 3H7" />
                        </svg>
                      </div>
                      <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-slate-500">
                        04 · Version Control
                      </span>
                    </div>
                    <div>
                      <h2 className="text-xl font-bold text-white group-hover:text-purple-300 transition-colors">
                        Git &amp; GitHub Terminal
                      </h2>
                      <p className="text-sm text-slate-300 mt-1.5 leading-relaxed">
                        Learn repositories, staging, commits, branching, merge conflicts, and Pull Requests across 11 validated terminal scenarios.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-white/[0.06] text-[11px] font-mono">
                    <span className="text-slate-500">11 Scenarios · Interactive CLI</span>
                    <span className="text-purple-400 group-hover:translate-x-1 transition-transform">
                      Open Terminal →
                    </span>
                  </div>
                </button>

                {/* 05: REST API & Auth Security Lab */}
                <button
                  type="button"
                  onClick={() => setStartMode('auth')}
                  className="group relative text-left p-7 bg-[#0B0F19] hover:bg-[#0F1524] transition-colors flex flex-col justify-between gap-6"
                >
                  <span className="absolute top-0 inset-x-0 h-0.5 bg-rose-400 scale-x-0 group-hover:scale-x-100 origin-left transition-transform duration-300" />
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="w-10 h-10 rounded-lg border border-rose-500/30 bg-rose-500/10 flex items-center justify-center font-mono text-xs font-black text-rose-300">
                        JWT
                      </div>
                      <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-slate-500">
                        05 · API Security
                      </span>
                    </div>
                    <div>
                      <h2 className="text-xl font-bold text-white group-hover:text-rose-300 transition-colors">
                        Auth &amp; JWT Security Lab
                      </h2>
                      <p className="text-sm text-slate-300 mt-1.5 leading-relaxed">
                        Inspect live JWT tokens, practice password hashing, and write Express Bearer &amp; RBAC middleware with instant HTTP 401/403 tests.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-white/[0.06] text-[11px] font-mono">
                    <span className="text-slate-500">Hashing · JWT · RBAC</span>
                    <span className="text-rose-400 group-hover:translate-x-1 transition-transform">
                      Open Lab →
                    </span>
                  </div>
                </button>

                {/* 06: DSA & Coding Interview Arena */}
                <button
                  type="button"
                  onClick={() => setStartMode('dsa')}
                  className="group relative text-left p-7 bg-[#0B0F19] hover:bg-[#0F1524] transition-colors flex flex-col justify-between gap-6"
                >
                  <span className="absolute top-0 inset-x-0 h-0.5 bg-cyan-400 scale-x-0 group-hover:scale-x-100 origin-left transition-transform duration-300" />
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="w-10 h-10 rounded-lg border border-cyan-500/30 bg-cyan-500/10 flex items-center justify-center font-mono text-xs font-black text-cyan-300">
                        O(n)
                      </div>
                      <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-slate-500">
                        06 · Algorithms
                      </span>
                    </div>
                    <div>
                      <h2 className="text-xl font-bold text-white group-hover:text-cyan-300 transition-colors">
                        DSA &amp; Interview Arena
                      </h2>
                      <p className="text-sm text-slate-300 mt-1.5 leading-relaxed">
                        Solve Two Sum, Palindrome, Binary Search, and Stack challenges with Big-O complexity targets and multi-case test suites.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-white/[0.06] text-[11px] font-mono">
                    <span className="text-slate-500">Big-O · Patterns · Tests</span>
                    <span className="text-cyan-400 group-hover:translate-x-1 transition-transform">
                      Enter Arena →
                    </span>
                  </div>
                </button>

                {/* 07: CSS Grid, Flexbox & UI Clone Studio */}
                <button
                  type="button"
                  onClick={() => setStartMode('uiclone')}
                  className="group relative text-left p-7 bg-[#0B0F19] hover:bg-[#0F1524] transition-colors flex flex-col justify-between gap-6"
                >
                  <span className="absolute top-0 inset-x-0 h-0.5 bg-sky-400 scale-x-0 group-hover:scale-x-100 origin-left transition-transform duration-300" />
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="w-10 h-10 rounded-lg border border-sky-500/30 bg-sky-500/10 flex items-center justify-center font-mono text-xs font-black text-sky-300">
                        CSS
                      </div>
                      <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-slate-500">
                        07 · Layout Craft
                      </span>
                    </div>
                    <div>
                      <h2 className="text-xl font-bold text-white group-hover:text-sky-300 transition-colors">
                        UI Clone &amp; Grid Studio
                      </h2>
                      <p className="text-sm text-slate-300 mt-1.5 leading-relaxed">
                        Recreate real navbars, 3-column responsive grids, and hero sections side-by-side against a live Target Reference UI.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-white/[0.06] text-[11px] font-mono">
                    <span className="text-slate-500">Flexbox · Grid · Tailwind</span>
                    <span className="text-sky-400 group-hover:translate-x-1 transition-transform">
                      Clone UI →
                    </span>
                  </div>
                </button>

                {/* 08: AI Prompt Engineering & API Lab */}
                <button
                  type="button"
                  onClick={() => setStartMode('ailab')}
                  className="group relative text-left p-7 bg-[#0B0F19] hover:bg-[#0F1524] transition-colors flex flex-col justify-between gap-6"
                >
                  <span className="absolute top-0 inset-x-0 h-0.5 bg-indigo-400 scale-x-0 group-hover:scale-x-100 origin-left transition-transform duration-300" />
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="w-10 h-10 rounded-lg border border-indigo-500/30 bg-indigo-500/10 flex items-center justify-center font-mono text-xs font-black text-indigo-300">
                        AI
                      </div>
                      <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-slate-500">
                        08 · AI Engineering
                      </span>
                    </div>
                    <div>
                      <h2 className="text-xl font-bold text-white group-hover:text-indigo-300 transition-colors">
                        AI Prompt &amp; API Lab
                      </h2>
                      <p className="text-sm text-slate-300 mt-1.5 leading-relaxed">
                        Experiment with system instructions, temperature, and structured JSON parsing for real AI-powered web applications.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-white/[0.06] text-[11px] font-mono">
                    <span className="text-slate-500">Prompts · JSON · Integration</span>
                    <span className="text-indigo-400 group-hover:translate-x-1 transition-transform">
                      Open AI Lab →
                    </span>
                  </div>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-8 max-w-4xl mx-auto w-full">
              <div className="border-b border-white/10 pb-6 space-y-2">
                <div className="text-[11px] font-mono uppercase tracking-[0.22em] text-emerald-400">
                  {selectedTrack === 'mern' ? 'MERN Stack // Initialization' : 'React + Tailwind // Initialization'}
                </div>
                <h1 className="text-3xl font-bold tracking-tight text-white">
                  Select starting template.
                </h1>
                <p className="text-sm text-slate-400">
                  Begin from minimal blank files to write every line yourself, or load a pre-seeded multi-file project.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-px bg-white/10 rounded-2xl overflow-hidden border border-white/10 shadow-2xl">
                <button
                  type="button"
                  onClick={selectedTrack === 'mern' ? startCleanWorkspace : startReactClean}
                  className="group relative text-left p-7 bg-[#0B0F19] hover:bg-[#0F1524] transition-colors flex flex-col justify-between gap-6"
                >
                  <span className="absolute top-0 inset-x-0 h-0.5 bg-sky-400 scale-x-0 group-hover:scale-x-100 origin-left transition-transform duration-300" />
                  <div className="space-y-4">
                    <div className="w-10 h-10 rounded-lg border border-sky-500/30 bg-sky-500/10 flex items-center justify-center text-sky-400">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                    </div>
                    <div>
                      <h2 className="text-lg font-bold text-white group-hover:text-sky-300 transition-colors">
                        Start Clean (Blank Files)
                      </h2>
                      <p className="text-sm text-slate-300 mt-1.5 leading-relaxed">
                        {selectedTrack === 'mern'
                          ? 'Blank server.js and empty MongoDB so you can build routes, imports, and schemas from scratch.'
                          : 'Minimal React + Tailwind CSS skeleton (package.json, index.html, src/index.css, clean src/App.jsx).'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-white/[0.06] text-[11px] font-mono">
                    <span className="text-slate-500">Includes Learning Curve</span>
                    <span className="text-sky-400 group-hover:translate-x-1 transition-transform">Start Clean →</span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => (selectedTrack === 'mern' ? startWithSeed(PRESETS[0]) : startReactTailwind())}
                  className="group relative text-left p-7 bg-[#0B0F19] hover:bg-[#0F1524] transition-colors flex flex-col justify-between gap-6"
                >
                  <span className="absolute top-0 inset-x-0 h-0.5 bg-emerald-400 scale-x-0 group-hover:scale-x-100 origin-left transition-transform duration-300" />
                  <div className="space-y-4">
                    <div className="w-10 h-10 rounded-lg border border-emerald-500/30 bg-emerald-500/10 flex items-center justify-center text-emerald-400">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                      </svg>
                    </div>
                    <div>
                      <h2 className="text-lg font-bold text-white group-hover:text-emerald-300 transition-colors">
                        Start with Seed
                      </h2>
                      <p className="text-sm text-slate-300 mt-1.5 leading-relaxed">
                        {selectedTrack === 'mern'
                          ? 'Pre-seeded students & courses MongoDB collections with multi-file Express + HTTP + React routes.'
                          : 'Starter React + Tailwind project with WelcomeCard.jsx component, interactive state, and styling.'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-white/[0.06] text-[11px] font-mono">
                    <span className="text-slate-500">Ready-to-Run Sample</span>
                    <span className="text-emerald-400 group-hover:translate-x-1 transition-transform">Start Seeded →</span>
                  </div>
                </button>
              </div>
            </div>
          )}
        </main>
      </div>
    );
  }

  if (startMode === 'js') {
    return (
      <JsCodingStudio
        onBack={() => {
          setChooserStep('track');
          setStartMode('chooser');
        }}
      />
    );
  }

  if (startMode === 'auth') {
    return (
      <AuthSecurityLab
        onBack={() => {
          setChooserStep('track');
          setStartMode('chooser');
        }}
      />
    );
  }

  if (startMode === 'dsa') {
    return (
      <DsaArenaStudio
        onBack={() => {
          setChooserStep('track');
          setStartMode('chooser');
        }}
      />
    );
  }

  if (startMode === 'uiclone') {
    return (
      <UiCloneStudio
        onBack={() => {
          setChooserStep('track');
          setStartMode('chooser');
        }}
      />
    );
  }

  if (startMode === 'ailab') {
    return (
      <AiPromptLab
        onBack={() => {
          setChooserStep('track');
          setStartMode('chooser');
        }}
      />
    );
  }

  if (startMode === 'github') {
    const gitStages = LEARNING_CURVES.github;
    const activeGitStage = gitStages[Math.min(gitStageIdx, gitStages.length - 1)];
    const activeScenario = GIT_SCENARIOS[Math.min(gitScenarioIdx, GIT_SCENARIOS.length - 1)];
    const passedCount = Object.values(gitCompleted).filter(Boolean).length;

    const appendLines = (newLines: { kind: 'cmd' | 'out' | 'err' | 'ok'; text: string }[]) => {
      setGitTermLines((prev) => [...prev, ...newLines]);
      setTimeout(() => {
        gitTermEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 40);
    };

    const runGitCommand = (e: React.FormEvent) => {
      e.preventDefault();
      const raw = gitInput.trim();
      if (!raw) return;

      setGitCmdHistory((prev) => [raw, ...prev.slice(0, 29)]);
      setGitHistPos(-1);
      setGitInput('');

      const promptLine = { kind: 'cmd' as const, text: `~/futurelab-app (${gitRepoState.branch}) $ ${raw}` };

      if (raw === 'clear') {
        setGitTermLines([]);
        return;
      }

      if (raw === 'help') {
        appendLines([
          promptLine,
          { kind: 'out', text: 'Shell helpers: ls, cat <file>, touch <file>, clear, help' },
          { kind: 'out', text: 'Git helpers: git status, git branch, git log, git restore <file>, git stash pop' },
          { kind: 'out', text: `Current Scenario (${gitScenarioIdx + 1}/${GIT_SCENARIOS.length}): ${activeScenario.prompt}` },
        ]);
        return;
      }

      if (raw === 'ls') {
        appendLines([promptLine, { kind: 'out', text: Object.keys(gitVirtualFiles).join('   ') }]);
        return;
      }

      if (raw.startsWith('touch ')) {
        const fname = raw.slice(6).trim();
        if (!fname) {
          appendLines([promptLine, { kind: 'err', text: 'touch: missing file operand' }]);
          return;
        }
        setGitVirtualFiles((prev) => ({ ...prev, [fname]: prev[fname] ?? '' }));
        appendLines([promptLine, { kind: 'ok', text: `Created ${fname}` }]);
        return;
      }

      if (raw.startsWith('cat ')) {
        const fname = raw.slice(4).trim();
        if (!(fname in gitVirtualFiles)) {
          appendLines([promptLine, { kind: 'err', text: `cat: ${fname}: No such file` }]);
          return;
        }
        appendLines([promptLine, { kind: 'out', text: gitVirtualFiles[fname] || '(empty file)' }]);
        return;
      }

      const firstToken = raw.split(/\s+/)[0];
      if (firstToken !== 'git') {
        const typoHint =
          /^g(it|ti|t)$/i.test(firstToken) || firstToken === 'gi'
            ? ` — did you mean "git"?`
            : '';
        appendLines([
          promptLine,
          { kind: 'err', text: `bash: ${firstToken}: command not found${typoHint}` },
        ]);
        return;
      }

      if (raw === 'git stash pop') {
        appendLines([promptLine, { kind: 'ok', text: 'Dropped refs/stash@{0} and restored working tree edits.' }]);
        return;
      }

      if (raw.startsWith('git restore ')) {
        const target = raw.slice(12).trim();
        appendLines([promptLine, { kind: 'ok', text: `Restored ${target || 'working tree'} to last commit.` }]);
        return;
      }

      if (raw === 'git status') {
        appendLines([
          promptLine,
          { kind: 'out', text: `On branch ${gitRepoState.branch}` },
          {
            kind: 'out',
            text: gitRepoState.initialized
              ? gitRepoState.staged > 0
                ? `Changes to be committed: ${gitRepoState.staged} file(s) staged`
                : 'nothing to commit, working tree clean'
              : 'fatal: not a git repository (run "git init" first)',
          },
        ]);
        return;
      }

      if (raw === 'git branch') {
        appendLines([
          promptLine,
          { kind: 'out', text: `* ${gitRepoState.branch}` },
          ...(gitRepoState.branch !== 'main' ? [{ kind: 'out' as const, text: '  main' }] : []),
        ]);
        return;
      }

      if (raw === 'git log' || raw === 'git log --oneline') {
        appendLines([
          promptLine,
          {
            kind: 'out',
            text:
              gitRepoState.commits > 0
                ? 'a1b2c3d (HEAD -> main) Initial commit'
                : 'fatal: your current branch does not have any commits yet',
          },
        ]);
        return;
      }

      if (gitScenarioIdx === 10 && !conflictResolved) {
        appendLines([
          promptLine,
          {
            kind: 'err',
            text: 'error: Committing is not possible because you have unmerged files in src/App.jsx. Resolve the conflict above first!',
          },
        ]);
        return;
      }

      const result = activeScenario.validate(raw);
      if (!result.ok) {
        appendLines([
          promptLine,
          { kind: 'err', text: result.error || 'Invalid or misspelled command for this scenario.' },
        ]);
        return;
      }

      if (result.patch) {
        setGitRepoState((prev) => ({ ...prev, ...result.patch }));
      }
      setGitCompleted((prev) => ({ ...prev, [gitScenarioIdx]: true }));
      reportAdvanceCodingActivity({
        dedupeKey: `git_sc_${gitScenarioIdx}`,
        title: `Git & GitHub: ${activeScenario.title}`,
        category: 'Git & GitHub',
        points: 20,
        score: 100,
        type: 'game',
      }).then((awarded) => {
        if (awarded) toast.success('+20 XP earned on your Dashboard!');
      });

      const okLines = (result.output || ['Success!']).map((line) => ({
        kind: 'ok' as const,
        text: line,
      }));

      const hasNext = gitScenarioIdx < GIT_SCENARIOS.length - 1;
      appendLines([
        promptLine,
        ...okLines,
        {
          kind: 'out',
          text: hasNext
            ? `✓ Scenario ${gitScenarioIdx + 1} passed! Proceeding to Scenario ${gitScenarioIdx + 2}...`
            : `🎉 All ${GIT_SCENARIOS.length} Git & GitHub scenarios completed!`,
        },
      ]);

      if (hasNext) {
        const nextIdx = gitScenarioIdx + 1;
        setGitScenarioIdx(nextIdx);
        setGitStageIdx(GIT_SCENARIOS[nextIdx].stageIdx);
        toast.success(`Scenario ${gitScenarioIdx + 1} passed!`);
      } else {
        toast.success('All Git & GitHub scenarios completed!');
      }
    };

    return (
      <div className="flex flex-col h-full min-h-[calc(100vh-4rem)] bg-[#0A0E17] text-slate-100 rounded-2xl border border-white/10 overflow-hidden shadow-2xl">
        {/* Top Studio Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-[#070A11] border-b border-white/10">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setChooserStep('track');
                setStartMode('chooser');
              }}
              className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-xs font-bold text-slate-300 border border-slate-700"
            >
              ← Back
            </button>
            <div className="w-9 h-9 rounded-xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-lg">
              🐙
            </div>
            <div>
              <h1 className="text-sm sm:text-base font-black text-white tracking-tight">
                Git &amp; GitHub Interactive Studio
              </h1>
              <p className="text-[11px] text-slate-400">
                Learn version control concepts &amp; practice real Git commands across {GIT_SCENARIOS.length} scenarios
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-[11px] font-mono font-bold">
              {passedCount}/{GIT_SCENARIOS.length} Scenarios Passed
            </span>
            <button
              type="button"
              onClick={() => {
                setGitScenarioIdx(0);
                setGitStageIdx(0);
                setGitCompleted({});
                setGitRepoState({
                  initialized: false,
                  branch: 'main',
                  staged: 0,
                  commits: 0,
                  pushed: false,
                  pulled: false,
                  merged: false,
                });
                setGitTermLines([
                  { kind: 'out', text: 'Terminal reset. Ready for Scenario 1!' },
                ]);
              }}
              className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-xs font-bold text-slate-300 border border-slate-700"
            >
              Reset Lab
            </button>
          </div>
        </div>

        {/* Split Pane: Left Concepts + Right Interactive Terminal */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0">
          {/* LEFT: Stage Selector & Concept Lesson */}
          <div className="lg:col-span-6 border-b lg:border-b-0 lg:border-r border-white/10 flex flex-col min-h-0 bg-[#0C111C]">
            <div className="p-3 border-b border-white/10 bg-[#080C15] flex items-center gap-1.5 overflow-x-auto">
              {gitStages.map((st, idx) => {
                const isActive = idx === gitStageIdx;
                const isDone = !!gitCompleted[idx];
                return (
                  <button
                    key={st.level}
                    type="button"
                    onClick={() => {
                      setGitStageIdx(idx);
                      setGitScenarioIdx(idx);
                    }}
                    className={`shrink-0 px-2.5 py-1.5 rounded-lg text-[11px] font-mono font-bold border transition ${
                      isActive
                        ? 'bg-purple-500/20 border-purple-400 text-purple-200'
                        : isDone
                        ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                        : 'bg-white/[0.03] border-white/10 text-slate-400 hover:text-white'
                    }`}
                  >
                    {isDone ? '✓ ' : ''}{idx + 1 < 10 ? `0${idx + 1}` : idx + 1}
                  </button>
                );
              })}
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              <div>
                <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.18em] text-purple-300">
                  <span>{activeGitStage.level}</span>
                  <span>•</span>
                  <span>{activeGitStage.difficulty}</span>
                </div>
                <h2 className="text-xl font-bold text-white mt-1">{activeGitStage.title}</h2>
                <p className="text-sm text-slate-200 mt-2 leading-relaxed">{activeGitStage.objective}</p>
              </div>

              <div className="rounded-xl border border-white/10 bg-[#070A11] p-3.5 space-y-2">
                <div className="text-[11px] font-mono uppercase tracking-widest text-slate-400">
                  Live Git Flow
                </div>
                <LearningMotionVisual track="github" stageIdx={gitStageIdx} />
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">{activeGitStage.visualCaption}</p>
              </div>

              <div className="space-y-3">
                <div className="text-[11px] font-mono uppercase tracking-[0.18em] text-slate-400">
                  Concepts &amp; Basic Commands
                </div>
                {activeGitStage.concepts.map((c, i) => (
                  <div key={i} className="rounded-xl border border-white/10 bg-[#080C15] p-4 space-y-2.5">
                    <code className="inline-block px-2.5 py-1 rounded bg-white/[0.06] border border-white/10 text-sm font-mono text-amber-300 font-semibold">
                      {c.term}
                    </code>
                    <div className="text-xs sm:text-sm text-sky-300 leading-relaxed">
                      <span className="font-bold">Stands For: </span>
                      <span className="text-slate-200">{c.standsFor}</span>
                    </div>
                    <div className="text-xs sm:text-sm text-purple-300 leading-relaxed">
                      <span className="font-bold">Represents: </span>
                      <span className="text-slate-200">{c.represents}</span>
                    </div>
                    <p className="text-sm text-slate-200 leading-relaxed">{c.explanation}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* RIGHT: Interactive Scenario + Command Terminal */}
          <div className="lg:col-span-6 flex flex-col min-h-0 bg-[#06090F]">
            {/* Scenario Brief Card */}
            <div className="p-4 border-b border-white/10 bg-[#0A0F1A] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-amber-300">
                  Scenario 0{gitScenarioIdx + 1} / 0{GIT_SCENARIOS.length} — {activeScenario.title}
                </span>
                <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
                  <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                    branch: <strong className="text-emerald-300">{gitRepoState.branch}</strong>
                  </span>
                  <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                    staged: <strong className="text-sky-300">{gitRepoState.staged}</strong>
                  </span>
                  <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                    commits: <strong className="text-purple-300">{gitRepoState.commits}</strong>
                  </span>
                </div>
              </div>
              <p className="text-sm sm:text-base font-semibold text-white">{activeScenario.prompt}</p>
              <div className="flex items-center justify-between gap-2 text-xs sm:text-sm text-slate-300">
                <span>
                  Try typing the command below. Misspelled or wrong commands show an error; valid commands advance automatically.
                </span>
                <button
                  type="button"
                  onClick={() => setGitInput(activeScenario.expectedHint)}
                  className="shrink-0 px-2.5 py-1 rounded-lg bg-white/[0.05] hover:bg-white/10 border border-white/10 font-mono text-[10px] text-amber-300"
                >
                  Hint
                </button>
              </div>
              {gitScenarioIdx === 10 && (
                <div className="rounded-xl border border-rose-500/30 bg-rose-950/20 p-3 space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-mono">
                    <span className="text-rose-300 font-bold">
                      MERGE CONFLICT in src/App.jsx {conflictResolved ? '(✓ Resolved)' : '(Unresolved)'}
                    </span>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => setConflictResolved(true)}
                        className="px-2 py-0.5 rounded bg-emerald-600/80 hover:bg-emerald-500 text-white text-[10px] font-bold"
                      >
                        Accept Incoming
                      </button>
                      <button
                        type="button"
                        onClick={() => setConflictResolved(true)}
                        className="px-2 py-0.5 rounded bg-indigo-600/80 hover:bg-indigo-500 text-white text-[10px] font-bold"
                      >
                        Accept Both
                      </button>
                    </div>
                  </div>
                  {!conflictResolved ? (
                    <pre className="text-[10px] font-mono text-slate-300 bg-black/50 p-2 rounded overflow-x-auto">{`<<<<<<< HEAD\n<h1>FutureLab Portal</h1>\n=======\n<h1>FutureLab Coding Studio</h1>\n>>>>>>> feature-login`}</pre>
                  ) : (
                    <div className="text-[11px] font-mono text-emerald-300">
                      ✓ Conflict markers removed cleanly. Now run: git commit -m "Resolve conflict"
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Terminal Output Window */}
            <div className="flex-1 overflow-y-auto p-4 font-mono text-xs space-y-1.5 min-h-[260px]">
              {gitTermLines.map((line, i) => (
                <div
                  key={i}
                  className={
                    line.kind === 'cmd'
                      ? 'text-sky-300 font-bold pt-1'
                      : line.kind === 'err'
                      ? 'text-rose-400'
                      : line.kind === 'ok'
                      ? 'text-emerald-300'
                      : 'text-slate-400'
                  }
                >
                  {line.text}
                </div>
              ))}
              <div ref={gitTermEndRef} />
            </div>

            {/* Terminal Command Prompt */}
            <form
              onSubmit={runGitCommand}
              className="flex items-center gap-2 px-4 py-3 border-t border-white/10 bg-[#080C15]"
            >
              <span className="font-mono text-xs font-bold text-emerald-400 shrink-0">
                ~/futurelab-app ({gitRepoState.branch}) $
              </span>
              <input
                type="text"
                value={gitInput}
                onChange={(e) => setGitInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowUp' && gitCmdHistory.length > 0) {
                    e.preventDefault();
                    const nextPos = Math.min(gitHistPos + 1, gitCmdHistory.length - 1);
                    setGitHistPos(nextPos);
                    setGitInput(gitCmdHistory[nextPos]);
                  } else if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    if (gitHistPos <= 0) {
                      setGitHistPos(-1);
                      setGitInput('');
                    } else {
                      const nextPos = gitHistPos - 1;
                      setGitHistPos(nextPos);
                      setGitInput(gitCmdHistory[nextPos]);
                    }
                  }
                }}
                placeholder={`Type command (e.g. ${activeScenario.expectedHint})...`}
                autoFocus
                className="flex-1 bg-transparent text-xs font-mono text-white placeholder-slate-600 focus:outline-none"
              />
              <button
                type="submit"
                className="px-3.5 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-xs font-bold text-white transition"
              >
                Run ↵
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full min-h-[calc(100vh-4rem)] bg-slate-950 text-slate-100 rounded-2xl border border-slate-800 overflow-hidden shadow-2xl">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-slate-900 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              setSelectedTrack(startMode === 'react' || startMode === 'react-clean' ? 'react' : 'mern');
              setChooserStep('mode');
              setStartMode('chooser');
            }}
            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 border border-slate-700 transition"
          >
            ← Back
          </button>
          <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-lg">
            🍃
          </div>
          <div>
            <h1 className="text-sm sm:text-base font-black text-white tracking-tight">
              Multi-File Express, HTTP, React &amp; MongoDB Sandbox
            </h1>
            <p className="text-xs sm:text-sm text-slate-400">
              Create modules, import/require across files, test endpoints &amp; track errors live
            </p>
          </div>
        </div>

        {/* Presets (only active in Seed mode) */}
        <div className="flex flex-wrap items-center gap-2">
          {PRESETS.map((p) => {
            const isDisabled = startMode !== 'seed';
            const isActive = startMode === 'seed' && presetId === p.id;
            return (
              <button
                key={p.id}
                type="button"
                disabled={isDisabled}
                title={isDisabled ? 'Switch to Seed mode (Start Mode) to use templates' : p.label}
                onClick={() => applyPreset(p)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${isDisabled
                  ? 'bg-slate-900 text-slate-600 border-slate-800 opacity-45 cursor-not-allowed'
                  : isActive
                    ? 'bg-emerald-600 text-white border-emerald-400 shadow-lg shadow-emerald-600/20'
                    : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                  }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>

        {/* Entry File + Run */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-1">
            <span className="text-[10px] font-black uppercase text-slate-500">Entry:</span>
            <select
              value={entryServer}
              onChange={(e) => setEntryServer(e.target.value)}
              className="bg-transparent text-xs font-mono text-amber-300 focus:outline-none"
            >
              {serverEntryCandidates.map((f) => (
                <option key={f.path} value={f.path} className="bg-slate-900 text-white">
                  {f.path}
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={isMongoScript ? runMongoScript : runProject}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black tracking-wide shadow-lg shadow-indigo-600/25 transition flex items-center gap-1.5"
          >
            <span>▶</span>
            <span>{isMongoScript ? 'Run Mongo Script' : 'Run Server & App'}</span>
          </button>
          <button
            onClick={resetDatabase}
            className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold border border-slate-700 transition"
          >
            Reset DB
          </button>
          <button
            onClick={() => {
              setChooserStep('track');
              setStartMode('chooser');
            }}
            className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold border border-slate-700 transition"
          >
            Start Mode
          </button>
          <button
            type="button"
            onClick={() => {
              const label = startMode === 'react' || startMode === 'react-clean' ? 'react-tailwind' : 'mern-sandbox';
              exportFilesAsZip(files, `futurelab-${label}.zip`);
              toast.success('Project exported as .ZIP!');
            }}
            className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold border border-slate-700 transition"
          >
            ⬇ Export .ZIP
          </button>
          <button
            type="button"
            onClick={async () => {
              const isReact = startMode === 'react' || startMode === 'react-clean';
              const awarded = await reportAdvanceCodingActivity({
                dedupeKey: `submit_${startMode}_${files.length}`,
                title: isReact ? 'React + Tailwind Project Snapshot' : 'MERN Stack Project Snapshot',
                category: isReact ? 'React' : 'MERN Stack',
                points: 30,
                score: 100,
                type: 'lesson',
              });
              toast.success(awarded ? 'Project submitted! +30 XP awarded to your Dashboard.' : 'Project snapshot saved!');
            }}
            className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition"
          >
            ✓ Submit XP
          </button>
          <button
            type="button"
            onClick={() => setShowLearnModal(true)}
            className={`px-3.5 py-2 rounded-xl text-xs font-black border transition flex items-center gap-1.5 ${startMode === 'clean' || startMode === 'react-clean'
              ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 border-amber-300 shadow-lg shadow-amber-500/25'
              : 'bg-slate-800 hover:bg-slate-700 text-amber-300 border-slate-700'
              }`}
          >
            <span>📘</span>
            <span>Learn</span>
          </button>
        </div>
      </div>

      {/* Main Workspace */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0">
        {/* Left File Explorer Sidebar */}
        <div className="lg:col-span-2 bg-slate-900/60 border-b lg:border-b-0 lg:border-r border-slate-800 flex flex-col">
          <div className="flex items-center justify-between px-3 py-2.5 border-b border-slate-800">
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
              Project Files
            </span>
            <button
              onClick={() => setShowNewFileInput((v) => !v)}
              className="px-2 py-0.5 rounded-md bg-indigo-600/20 hover:bg-indigo-600 text-indigo-300 hover:text-white text-[11px] font-black transition"
            >
              + File
            </button>
          </div>

          {showNewFileInput && (
            <form onSubmit={handleCreateFile} className="p-2 border-b border-slate-800 space-y-1.5 bg-slate-950/60">
              <input
                autoFocus
                value={newFileName}
                onChange={(e) => setNewFileName(e.target.value)}
                placeholder="e.g. routes/users.js"
                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono text-white focus:outline-none focus:border-indigo-500"
              />
              <div className="flex gap-1">
                <button
                  type="submit"
                  className="flex-1 py-1 rounded-md bg-emerald-600 text-white text-[11px] font-bold"
                >
                  Create
                </button>
                <button
                  type="button"
                  onClick={() => setShowNewFileInput(false)}
                  className="px-2 py-1 rounded-md bg-slate-800 text-slate-400 text-[11px]"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {files.map((f) => {
              const hasErr = errors.some((er) => er.file === f.path);
              const isEntry = f.path === entryServer;
              return (
                <div
                  key={f.path}
                  onClick={() => setActivePath(f.path)}
                  className={`group flex items-center justify-between px-2.5 py-1.5 rounded-lg cursor-pointer text-xs font-mono transition ${activePath === f.path
                    ? 'bg-indigo-600/20 text-white border border-indigo-500/40'
                    : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-200'
                    }`}
                >
                  <div className="flex items-center gap-1.5 truncate">
                    <span
                      className={`w-1.5 h-1.5 rounded-full shrink-0 ${hasErr
                        ? 'bg-rose-500 animate-pulse'
                        : f.path.endsWith('.jsx')
                          ? 'bg-sky-400'
                          : f.path.endsWith('.mongodb.js')
                            ? 'bg-emerald-400'
                            : 'bg-amber-400'
                        }`}
                    />
                    <span className="truncate">{f.path}</span>
                    {isEntry && (
                      <span className="text-[9px] px-1 rounded bg-amber-500/20 text-amber-300 font-sans font-black">
                        ENTRY
                      </span>
                    )}
                  </div>
                  {files.length > 1 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteFile(f.path);
                      }}
                      title="Delete file"
                      className="opacity-0 group-hover:opacity-100 text-slate-500 hover:text-rose-400 px-1"
                    >
                      ×
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Center Code Editor + Console */}
        <div className="lg:col-span-5 flex flex-col border-b lg:border-b-0 lg:border-r border-slate-800 min-h-[460px]">
          <div className="flex items-center justify-between px-3 py-2 bg-slate-900/70 border-b border-slate-800">
            <span className="text-xs font-mono font-bold text-slate-200">{activeFile.path}</span>
            <span className="text-[10px] text-slate-500">
              Supports <code className="text-amber-300">require('./...')</code> &amp;{' '}
              <code className="text-sky-300">import ... from './...'</code>
            </span>
          </div>

          <div className="flex-1 min-h-[280px]">
            <Editor
              height="100%"
              path={activeFile.path}
              language="javascript"
              theme="vs-dark"
              value={activeFile.content}
              onMount={handleEditorMount}
              onChange={(val) => {
                const updated = val ?? '';
                setFiles((prev) =>
                  prev.map((f) => (f.path === activeFile.path ? { ...f, content: updated } : f))
                );
              }}
              options={{
                minimap: { enabled: false },
                fontSize: 13,
                wordWrap: 'on',
                automaticLayout: true,
                scrollBeyondLastLine: false,
                padding: { top: 10 },
              }}
            />
          </div>

          {/* Console Output */}
          <div className="h-44 bg-slate-950 border-t border-slate-800 flex flex-col">
            <div className="flex items-center justify-between px-3 py-1.5 bg-slate-900/80 border-b border-slate-800">
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                Server Console &amp; Network Log
              </span>
              <button
                onClick={() => setLogs([])}
                className="text-[10px] font-bold text-slate-500 hover:text-slate-300"
              >
                Clear
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-3 font-mono text-xs space-y-1">
              {logs.length === 0 ? (
                <div className="text-slate-600">Ready. Run your server or test an endpoint.</div>
              ) : (
                logs.map((l, i) => (
                  <div
                    key={i}
                    className={
                      l.kind === 'err'
                        ? 'text-rose-400 whitespace-pre-wrap'
                        : l.kind === 'api'
                          ? 'text-cyan-300 whitespace-pre-wrap'
                          : 'text-emerald-300 whitespace-pre-wrap'
                    }
                  >
                    <span className="text-slate-600 mr-2">[{l.ts}]</span>
                    {l.text}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right: Endpoint Tester | Live React App | MongoDB Explorer | Error Tracker */}
        <div className="lg:col-span-5 flex flex-col min-h-[460px] bg-slate-900/40">
          <div className="flex flex-wrap items-center gap-1 px-3 py-2 bg-slate-900/70 border-b border-slate-800">
            {[
              { id: 'api' as const, label: `🔌 Endpoint Tester (${registeredRoutes.length})` },
              { id: 'preview' as const, label: '⚛️ React App' },
              { id: 'database' as const, label: `🍃 MongoDB (${collections.length})` },
              { id: 'challenges' as const, label: '🎯 Challenges' },
              {
                id: 'errors' as const,
                label: errors.length > 0 ? `🚨 Errors (${errors.length})` : '✅ Errors (0)',
              },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setRightTab(t.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${rightTab === t.id
                  ? t.id === 'errors' && errors.length > 0
                    ? 'bg-rose-600 text-white'
                    : 'bg-indigo-600 text-white'
                  : t.id === 'errors' && errors.length > 0
                    ? 'bg-rose-500/15 text-rose-300 hover:bg-rose-500/25'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto">
            {/* ENDPOINT TESTER */}
            {rightTab === 'api' && (
              <div className="p-4 space-y-4">
                {registeredRoutes.length > 0 && (
                  <div>
                    <div className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">
                      Active Express Routes (Click to Test)
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {registeredRoutes.map((r, i) => (
                        <button
                          key={`${r.method}-${r.pattern}-${i}`}
                          onClick={() => {
                            setApiMethod(r.method as any);
                            setApiPath(r.pattern);
                            if (r.method === 'GET' || r.method === 'DELETE') {
                              sendApiRequest(r.method, r.pattern);
                            }
                          }}
                          className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-mono flex items-center gap-1.5 transition"
                        >
                          <span
                            className={`font-black ${r.method === 'GET'
                              ? 'text-emerald-400'
                              : r.method === 'POST'
                                ? 'text-amber-400'
                                : r.method === 'DELETE'
                                  ? 'text-rose-400'
                                  : 'text-sky-400'
                              }`}
                          >
                            {r.method}
                          </span>
                          <span className="text-slate-200">{r.pattern}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap gap-2">
                  <select
                    value={apiMethod}
                    onChange={(e) => setApiMethod(e.target.value as any)}
                    className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-black text-amber-300"
                  >
                    <option value="GET">GET</option>
                    <option value="POST">POST</option>
                    <option value="PATCH">PATCH</option>
                    <option value="PUT">PUT</option>
                    <option value="DELETE">DELETE</option>
                  </select>
                  <input
                    value={apiPath}
                    onChange={(e) => setApiPath(e.target.value)}
                    placeholder="/api/students"
                    className="flex-1 min-w-[160px] px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono text-white"
                  />
                  <button
                    onClick={() => sendApiRequest()}
                    className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-black"
                  >
                    Send Request
                  </button>
                </div>

                {(apiMethod === 'POST' || apiMethod === 'PATCH' || apiMethod === 'PUT') && (
                  <div>
                    <div className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">
                      JSON Request Body
                    </div>
                    <textarea
                      rows={4}
                      value={apiBody}
                      onChange={(e) => setApiBody(e.target.value)}
                      className="w-full p-3 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono text-slate-200"
                    />
                  </div>
                )}

                <details className="rounded-xl bg-slate-950/60 border border-slate-800 p-2.5">
                  <summary className="cursor-pointer text-[10px] font-black uppercase tracking-widest text-slate-400">
                    Request Headers (JSON)
                  </summary>
                  <textarea
                    rows={3}
                    value={apiHeaders}
                    onChange={(e) => setApiHeaders(e.target.value)}
                    className="mt-2 w-full p-2.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono text-amber-200"
                  />
                </details>

                {apiHistory.length > 0 && (
                  <div>
                    <div className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">
                      Recent Request History
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {apiHistory.map((h, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            setApiMethod(h.method as any);
                            setApiPath(h.path);
                            if (h.body && h.body !== '{}') setApiBody(h.body);
                          }}
                          className="px-2 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-[10px] font-mono text-slate-300 flex items-center gap-1.5"
                        >
                          <span className="font-bold text-cyan-300">{h.method}</span>
                          <span>{h.path}</span>
                          <span className={h.status < 300 ? 'text-emerald-400' : 'text-rose-400'}>{h.status}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {apiResponse && (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                        Response
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-black ${apiResponse.status < 300
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : apiResponse.status < 500
                            ? 'bg-amber-500/20 text-amber-300'
                            : 'bg-rose-500/20 text-rose-300'
                          }`}
                      >
                        HTTP {apiResponse.status}
                      </span>
                      {apiResponse.ms !== undefined && (
                        <span className="text-[10px] text-slate-500 font-mono">{apiResponse.ms}ms</span>
                      )}
                    </div>
                    <pre className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-cyan-300 overflow-x-auto max-h-80">
                      {typeof apiResponse.data === 'string'
                        ? apiResponse.data
                        : JSON.stringify(apiResponse.data, null, 2)}
                    </pre>
                  </div>
                )}
              </div>
            )}

            {/* LIVE REACT PREVIEW (WITH TAILWIND CSS + RESPONSIVE TOGGLE) */}
            {rightTab === 'preview' && (
              <div className="flex flex-col h-full">
                {customCss && <style>{customCss}</style>}
                <div className="flex items-center justify-between px-3 py-2 bg-slate-950/60 border-b border-slate-800">
                  <span className="text-[10px] font-black uppercase tracking-widest text-emerald-400">
                    Tailwind CSS Enabled
                  </span>
                  <div className="flex items-center gap-1 bg-slate-900 p-0.5 rounded-lg border border-slate-800">
                    {(['desktop', 'mobile'] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setViewportMode(m)}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-bold capitalize transition ${viewportMode === m ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-white'
                          }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex-1 overflow-auto p-2 flex justify-center bg-slate-950/40">
                  <div
                    className={`h-full rounded-xl overflow-auto transition-all ${viewportMode === 'mobile' ? 'w-[375px] border border-slate-700 shadow-2xl' : 'w-full'
                      }`}
                  >
                    <PreviewBoundary key={previewKey}>
                      {PreviewComponent ? (
                        <PreviewComponent />
                      ) : (
                        <div className="p-8 text-center text-slate-500 text-sm">
                          Click <strong className="text-white">Run Server &amp; App</strong> to render React.
                        </div>
                      )}
                    </PreviewBoundary>
                  </div>
                </div>
              </div>
            )}

            {/* MONGODB COLLECTIONS */}
            {rightTab === 'database' && (
              <div className="p-4 space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  {collections.map((col) => (
                    <button
                      key={col}
                      onClick={() => setSelectedCollection(col)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${selectedCollection === col
                        ? 'bg-emerald-600/20 text-emerald-300 border-emerald-500/40'
                        : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-white'
                        }`}
                    >
                      {col} ({(dbState[col] || []).length})
                    </button>
                  ))}
                </div>
                <div className="space-y-2">
                  {currentDocs.map((doc) => (
                    <pre
                      key={doc._id}
                      className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-emerald-300 overflow-x-auto"
                    >
                      {JSON.stringify(doc, null, 2)}
                    </pre>
                  ))}
                </div>
              </div>
            )}

            {/* AUTO-GRADED SANDBOX CHALLENGES */}
            {rightTab === 'challenges' && (
              <div className="p-4 space-y-4">
                <div>
                  <div className="text-xs font-black uppercase tracking-widest text-amber-300">
                    Auto-Graded Sandbox Challenges
                  </div>
                  <p className="text-sm text-slate-300 mt-1">
                    Verify your live endpoints or React UI directly against automated checks to earn XP.
                  </p>
                </div>

                {(startMode === 'react' || startMode === 'react-clean'
                  ? [
                      {
                        id: 'react-state',
                        title: 'Checkpoint 1 · Interactive State & Events',
                        desc: 'Use useState(...) and an onClick or onChange handler inside src/App.jsx.',
                        xp: '+25 XP',
                      },
                      {
                        id: 'react-responsive',
                        title: 'Checkpoint 2 · Dynamic .map() List & Responsive Breakpoint',
                        desc: 'Render an array with .map(...) and style with a responsive Tailwind prefix (sm:, md:, or lg:).',
                        xp: '+35 XP',
                      },
                    ]
                  : [
                      {
                        id: 'mern-health',
                        title: 'Challenge 1 · Health Check Endpoint',
                        desc: 'Expose GET /api/health returning HTTP 200 and a JSON object.',
                        xp: '+25 XP',
                      },
                      {
                        id: 'mern-crud',
                        title: 'Challenge 2 · Full MongoDB CRUD Roundtrip',
                        desc: 'Implement POST /api/students (201), GET /api/students (200 array), and DELETE /api/students/:id (200).',
                        xp: '+35 XP',
                      },
                    ]
                ).map((ch) => {
                  const isPassed = !!passedChallenges[ch.id];
                  return (
                    <div
                      key={ch.id}
                      className={`p-4 rounded-xl border space-y-2.5 ${
                        isPassed
                          ? 'bg-emerald-950/30 border-emerald-500/40'
                          : 'bg-slate-950/70 border-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="text-xs font-black text-white">
                          {isPassed ? '✓ ' : ''}
                          {ch.title}
                        </h4>
                        <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 text-[10px] font-mono font-bold">
                          {ch.xp}
                        </span>
                      </div>
                      <p className="text-sm text-slate-200 leading-relaxed">{ch.desc}</p>
                      <button
                        type="button"
                        onClick={() => runSandboxChallenge(ch.id)}
                        className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition"
                      >
                        Run Verification Check
                      </button>
                      {challengeOutput?.id === ch.id && (
                        <div
                          className={`text-xs font-mono p-2.5 rounded-lg border ${
                            challengeOutput.pass
                              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                              : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                          }`}
                        >
                          {challengeOutput.pass ? '✓ ' : '✗ '}
                          {challengeOutput.detail}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* ERROR TRACKER & LINE DIAGNOSTICS */}
            {rightTab === 'errors' && (
              <div className="p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black uppercase tracking-widest text-slate-400">
                    Error Tracker &amp; Diagnostics
                  </span>
                  {errors.length > 0 && (
                    <button
                      onClick={() => setErrors([])}
                      className="text-xs font-bold text-slate-400 hover:text-white"
                    >
                      Clear Errors
                    </button>
                  )}
                </div>

                {errors.length === 0 ? (
                  <div className="p-6 rounded-2xl bg-emerald-950/30 border border-emerald-500/20 text-emerald-300 text-xs text-center">
                    No active errors! All modules, imports, and endpoints compiled cleanly.
                  </div>
                ) : (
                  errors.map((err) => (
                    <div
                      key={err.id}
                      className="p-3.5 rounded-xl bg-rose-950/40 border border-rose-500/40 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 text-[10px] font-black uppercase">
                            {err.phase}
                          </span>
                          <span className="text-xs font-mono font-bold text-white">
                            {err.file}
                            {err.line ? `:${err.line}` : ''}
                          </span>
                          {err.endpoint && (
                            <span className="text-[11px] font-mono text-amber-300">{err.endpoint}</span>
                          )}
                        </div>
                        <button
                          onClick={() => jumpToError(err)}
                          className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-black transition"
                        >
                          Jump to Line {err.line ?? 1} →
                        </button>
                      </div>
                      <div className="text-xs font-mono text-rose-200">{err.message}</div>
                      {err.stack && (
                        <details className="text-[11px] font-mono text-slate-400">
                          <summary className="cursor-pointer hover:text-slate-200">View stack trace</summary>
                          <pre className="mt-1 p-2 rounded bg-slate-950 overflow-x-auto whitespace-pre-wrap">
                            {err.stack}
                          </pre>
                        </details>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Interactive Learning Curve Modal */}
      {showLearnModal && (() => {
        const defaultTrack: 'mern' | 'react' | 'github' =
          startMode === 'react' || startMode === 'react-clean' ? 'react' : 'mern';
        const trackKey: 'mern' | 'react' | 'github' = learnTrackOverride ?? defaultTrack;
        const stages = LEARNING_CURVES[trackKey];
        const safeIdx = Math.min(learnStageIndex, stages.length - 1);
        const stage = stages[safeIdx];
        const completedCount = stages.filter((_, idx) => completedLearnStages[`${trackKey}-${idx}`]).length;
        const difficultyColor =
          stage.difficulty === 'Beginner'
            ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
            : stage.difficulty === 'Intermediate'
              ? 'bg-sky-500/20 text-sky-300 border-sky-500/30'
              : stage.difficulty === 'Advanced'
                ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                : 'bg-purple-500/20 text-purple-300 border-purple-500/30';

        const selectStage = (idx: number) => {
          setLearnStageIndex(idx);
          setShowLearnExample(false);
          setLearnQuizAnswer(null);
          requestAnimationFrame(() => {
            learnBodyRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
          });
        };

        return (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-6">
            <div className="bg-[#0A0E17] border border-white/10 rounded-2xl max-w-5xl w-full h-[90vh] flex flex-col lg:flex-row shadow-[0_30px_90px_rgba(0,0,0,0.8)] overflow-hidden">
              {/* LEFT RAIL: Editorial Curriculum Spine & Ascending Curve */}
              <aside className="w-full lg:w-72 shrink-0 bg-[#070A11] border-b lg:border-b-0 lg:border-r border-white/10 flex flex-col">
                <div className="px-5 py-4 border-b border-white/10">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-indigo-400">
                      {trackKey === 'react'
                        ? 'React + Tailwind'
                        : trackKey === 'github'
                        ? 'Git & GitHub'
                        : 'MERN Architecture'}
                    </span>
                    <span className="text-[11px] font-mono text-slate-400">
                      {completedCount}/{stages.length}
                    </span>
                  </div>
                  <h2 className="text-sm font-bold text-white mt-1 tracking-tight">
                    Learning Curve
                  </h2>
                  <div className="mt-2.5 flex items-center gap-1">
                    {(['mern', 'react', 'github'] as const).map((tk) => (
                      <button
                        key={tk}
                        type="button"
                        onClick={() => {
                          setLearnTrackOverride(tk);
                          selectStage(0);
                        }}
                        className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase transition border ${
                          trackKey === tk
                            ? 'bg-indigo-500/20 border-indigo-400/50 text-indigo-200'
                            : 'bg-white/[0.02] border-white/10 text-slate-500 hover:text-slate-300'
                        }`}
                      >
                        {tk}
                      </button>
                    ))}
                  </div>
                  {/* Hairline segmented progress */}
                  <div className="mt-3 grid grid-cols-8 gap-1">
                    {stages.map((_, i) => (
                      <div
                        key={i}
                        className={`h-1 rounded-full transition-all ${completedLearnStages[`${trackKey}-${i}`]
                          ? 'bg-emerald-400'
                          : i === safeIdx
                            ? 'bg-indigo-400'
                            : 'bg-white/10'
                          }`}
                      />
                    ))}
                  </div>
                </div>

                {/* Stage Timeline List */}
                <nav className="flex lg:flex-col overflow-x-auto lg:overflow-y-auto p-2.5 gap-1.5 flex-1">
                  {stages.map((st, idx) => {
                    const isActive = idx === safeIdx;
                    const isDone = !!completedLearnStages[`${trackKey}-${idx}`];
                    return (
                      <button
                        key={st.level}
                        type="button"
                        onClick={() => selectStage(idx)}
                        className={`group shrink-0 lg:shrink w-56 lg:w-full text-left px-3 py-2.5 rounded-xl transition relative flex items-start gap-3 ${isActive
                          ? 'bg-white/[0.07] text-white'
                          : 'text-slate-400 hover:bg-white/[0.03] hover:text-slate-200'
                          }`}
                      >
                        {isActive && (
                          <span className="hidden lg:block absolute left-0 top-2.5 bottom-2.5 w-0.5 rounded-full bg-indigo-400" />
                        )}
                        <span
                          className={`mt-0.5 w-6 h-6 rounded-lg font-mono text-[11px] font-bold flex items-center justify-center shrink-0 border transition ${isDone
                            ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                            : isActive
                              ? 'bg-indigo-500/20 border-indigo-400/50 text-indigo-300'
                              : 'bg-white/[0.03] border-white/10 text-slate-500'
                            }`}
                        >
                          {isDone ? '✓' : `0${idx + 1}`}
                        </span>
                        <div className="min-w-0">
                          <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500">
                            {st.difficulty}
                          </div>
                          <div className="text-xs font-semibold leading-snug line-clamp-2 mt-0.5">
                            {st.title}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </nav>

                {/* Ascending Curve Mini-Visualization */}
                <div className="hidden lg:block px-5 py-4 border-t border-white/10 bg-[#05070C]">
                  <div className="flex items-center justify-between text-[10px] font-mono text-slate-500 mb-2">
                    <span>SKILL TRAJECTORY</span>
                    <span className="text-indigo-400">STAGE 0{safeIdx + 1}</span>
                  </div>
                  <svg viewBox="0 0 200 44" className="w-full h-11 overflow-visible">
                    <path
                      d="M 8 36 Q 75 34, 115 20 T 192 6"
                      fill="none"
                      stroke="rgba(255,255,255,0.1)"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                    <path
                      d="M 8 36 Q 75 34, 115 20 T 192 6"
                      fill="none"
                      stroke="#818cf8"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeDasharray="220"
                      strokeDashoffset={220 - ((safeIdx + 1) / stages.length) * 220}
                      className="transition-all duration-500"
                    />
                    {[
                      { x: 8, y: 36 },
                      { x: 34, y: 35 },
                      { x: 60, y: 32 },
                      { x: 86, y: 27 },
                      { x: 112, y: 21 },
                      { x: 138, y: 15 },
                      { x: 165, y: 10 },
                      { x: 192, y: 6 },
                    ].map((pt, i) => (
                      <circle
                        key={i}
                        cx={pt.x}
                        cy={pt.y}
                        r={i === safeIdx ? 4.5 : 2.5}
                        fill={
                          completedLearnStages[`${trackKey}-${i}`]
                            ? '#34d399'
                            : i === safeIdx
                              ? '#818cf8'
                              : '#334155'
                        }
                      />
                    ))}
                  </svg>
                </div>
              </aside>

              {/* RIGHT WORKSPACE: Editorial Lesson Canvas */}
              <div className="flex-1 flex flex-col min-w-0 bg-[#0C111C]">
                {/* Top Utility Bar */}
                <div className="flex items-center justify-between px-6 py-3.5 border-b border-white/10 bg-[#0A0E17]/80">
                  <div className="flex items-center gap-2 text-[11px] font-mono text-slate-400">
                    <span className="text-slate-500">{trackKey.toUpperCase()}</span>
                    <span className="text-slate-600">/</span>
                    <span className="text-indigo-300 font-semibold">STAGE 0{safeIdx + 1}</span>
                    <span className="text-slate-600">/</span>
                    <span className={`px-2 py-0.5 rounded border text-[10px] ${difficultyColor}`}>
                      {stage.difficulty}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowLearnModal(false)}
                    className="px-3 py-1 rounded-lg border border-white/10 hover:bg-white/5 text-[11px] font-mono text-slate-300 transition"
                  >
                    Close ✕
                  </button>
                </div>

                {/* Scrollable Lesson Content */}
                <div ref={learnBodyRef} className="flex-1 overflow-y-auto px-6 py-6 space-y-8 scroll-smooth">
                  {/* Editorial Hero */}
                  <header className="space-y-5">
                    <h3 className="text-2xl font-bold tracking-tight text-white leading-tight">
                      {stage.title}
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-1">
                      <div className="border-l-2 border-indigo-400/80 pl-4 space-y-1">
                        <div className="text-[11px] font-mono uppercase tracking-[0.18em] text-indigo-300">
                          Objective
                        </div>
                        <p className="text-sm text-slate-200 leading-relaxed">{stage.objective}</p>
                      </div>
                      <div className="border-l-2 border-emerald-400/80 pl-4 space-y-1">
                        <div className="text-[11px] font-mono uppercase tracking-[0.18em] text-emerald-300">
                          Expected Outcome
                        </div>
                        <p className="text-sm text-slate-200 leading-relaxed">{stage.outcome}</p>
                      </div>
                    </div>
                  </header>

                  {/* Blueprint Motion Canvas */}
                  <section className="rounded-xl border border-white/10 bg-[#070A11] overflow-hidden">
                    <div className="flex items-center justify-between px-4 py-2 border-b border-white/10 bg-white/[0.02]">
                      <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-slate-400">
                        Live Architecture Flow // Stage 0{safeIdx + 1}
                      </span>
                      <span className="flex items-center gap-1.5 text-[10px] font-mono text-emerald-400">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                        ACTIVE
                      </span>
                    </div>
                    <div className="p-4 bg-[radial-gradient(rgba(255,255,255,0.06)_1px,transparent_1px)] [background-size:16px_16px]">
                      <LearningMotionVisual track={trackKey} stageIdx={safeIdx} />
                      <p className="mt-2.5 text-xs sm:text-sm text-slate-300 leading-relaxed">{stage.visualCaption}</p>
                    </div>
                  </section>

                  {/* Concept Glossary & Mental Models */}
                  <section className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-[11px] font-mono uppercase tracking-[0.18em] text-slate-400">
                        Core Concepts — Stands For &amp; Represents
                      </h4>
                      <span className="text-[10px] font-mono text-slate-500">
                        {stage.concepts.length} concepts
                      </span>
                    </div>
                    <div className="rounded-xl border border-white/10 bg-[#080C15] divide-y divide-white/10">
                      {stage.concepts.map((c, cIdx) => (
                        <div key={cIdx} className="p-4 space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <code className="px-2.5 py-1 rounded-md bg-white/[0.05] border border-white/10 text-xs font-mono font-semibold text-amber-300">
                              {c.term}
                            </code>
                            <span className="text-[10px] font-mono text-slate-500">
                              0{cIdx + 1}
                            </span>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs sm:text-sm">
                            <div className="rounded-lg bg-white/[0.02] border border-white/[0.06] px-3 py-2 text-slate-200 leading-relaxed">
                              <span className="font-mono text-[11px] uppercase tracking-wider text-sky-400 block mb-0.5">
                                Stands For
                              </span>
                              {c.standsFor}
                            </div>
                            <div className="rounded-lg bg-white/[0.02] border border-white/[0.06] px-3 py-2 text-slate-200 leading-relaxed">
                              <span className="font-mono text-[11px] uppercase tracking-wider text-indigo-400 block mb-0.5">
                                Represents
                              </span>
                              {c.represents}
                            </div>
                          </div>
                          <p className="text-sm text-slate-200 leading-relaxed">{c.explanation}</p>
                        </div>
                      ))}
                    </div>
                  </section>

                  {/* Hands-On Mission Rail */}
                  <section className="space-y-3">
                    <h4 className="text-[11px] font-mono uppercase tracking-[0.18em] text-slate-400">
                      Hands-On Build Mission
                    </h4>
                    <div className="rounded-xl border border-white/10 bg-[#080C15] p-4 space-y-3">
                      {stage.mission.map((stepText, mIdx) => (
                        <div key={mIdx} className="flex items-start gap-3">
                          <span className="w-6 h-6 rounded-md bg-white/[0.05] border border-white/10 font-mono text-[11px] font-bold text-amber-300 flex items-center justify-center shrink-0">
                            {mIdx + 1}
                          </span>
                          <p className="text-sm text-slate-200 leading-relaxed pt-0.5">{stepText}</p>
                        </div>
                      ))}
                    </div>
                  </section>

                  {/* Checkpoint & Optional Hint */}
                  <section className="grid grid-cols-1 gap-4">
                    <div className="rounded-xl border border-white/10 bg-[#080C15] p-4 space-y-3">
                      <div className="text-[11px] font-mono uppercase tracking-[0.18em] text-purple-300">
                        Checkpoint Quiz
                      </div>
                      <p className="text-sm font-semibold text-white leading-relaxed">{stage.quiz.question}</p>
                      <div className="space-y-2">
                        {stage.quiz.options.map((opt, oIdx) => {
                          const picked = learnQuizAnswer === oIdx;
                          const isCorrect = oIdx === stage.quiz.correctIndex;
                          return (
                            <button
                              key={oIdx}
                              type="button"
                              onClick={() => setLearnQuizAnswer(oIdx)}
                              className={`w-full text-left px-3.5 py-2.5 rounded-lg border text-sm transition ${learnQuizAnswer === null
                                ? 'bg-white/[0.02] border-white/10 text-slate-200 hover:border-indigo-400/60'
                                : isCorrect
                                  ? 'bg-emerald-500/15 border-emerald-500/60 text-emerald-200'
                                  : picked
                                    ? 'bg-rose-500/15 border-rose-500/60 text-rose-200'
                                    : 'bg-white/[0.01] border-white/5 text-slate-500'
                                }`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                      {learnQuizAnswer !== null && (
                        <p
                          className={`text-sm px-3.5 py-2.5 rounded-lg border leading-relaxed ${learnQuizAnswer === stage.quiz.correctIndex
                            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                            : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                            }`}
                        >
                          {learnQuizAnswer === stage.quiz.correctIndex ? 'Correct — ' : 'Hint — '}
                          {stage.quiz.explanation}
                        </p>
                      )}
                    </div>

                    <div className="rounded-xl border border-dashed border-white/15 bg-white/[0.02] p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="text-sm font-semibold text-slate-200">
                            Reference Hint ({stage.hintFile})
                          </div>
                          <div className="text-xs text-slate-400">
                            Try coding from scratch first. Reveal only if you get stuck.
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setShowLearnExample((v) => !v)}
                          className="px-3 py-1.5 rounded-lg border border-white/15 hover:bg-white/5 text-xs font-mono text-slate-200"
                        >
                          {showLearnExample ? 'Hide Hint' : 'Reveal Hint'}
                        </button>
                      </div>

                      {showLearnExample && (
                        <div className="mt-3 space-y-2.5">
                          <pre className="p-3 rounded-lg bg-[#05070C] border border-white/10 text-xs font-mono text-emerald-300 overflow-x-auto">
                            {stage.hintCode}
                          </pre>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard?.writeText(stage.hintCode);
                                toast.success('Copied hint example!');
                              }}
                              className="px-3 py-1.5 rounded-lg border border-white/10 hover:bg-white/5 text-slate-200 text-[11px] font-mono"
                            >
                              Copy
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setFiles((prev) =>
                                  prev.map((f) =>
                                    f.path === activeFile.path ? { ...f, content: stage.hintCode } : f
                                  )
                                );
                                setShowLearnModal(false);
                                toast.success(`Inserted into ${activeFile.path}`);
                              }}
                              className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-semibold"
                            >
                              Insert into {activeFile.path}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </section>
                </div>

                {/* Bottom Action Bar */}
                <div className="flex items-center justify-between px-6 py-3.5 border-t border-white/10 bg-[#0A0E17]/90">
                  <button
                    type="button"
                    disabled={safeIdx === 0}
                    onClick={() => selectStage(Math.max(0, safeIdx - 1))}
                    className="px-3.5 py-2 rounded-lg border border-white/10 hover:bg-white/5 disabled:opacity-35 disabled:cursor-not-allowed text-xs font-semibold text-slate-200 transition"
                  >
                    ← Previous
                  </button>
                  <span className="text-[11px] font-mono text-slate-500">
                    0{safeIdx + 1} / 0{stages.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setCompletedLearnStages((prev) => ({
                        ...prev,
                        [`${trackKey}-${safeIdx}`]: true,
                      }));
                      if (safeIdx < stages.length - 1) {
                        selectStage(safeIdx + 1);
                        toast.success(`Stage ${safeIdx + 1} completed!`);
                      } else {
                        toast.success('Learning Curve completed! Start building in the sandbox.');
                        setShowLearnModal(false);
                      }
                    }}
                    className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white transition"
                  >
                    {safeIdx < stages.length - 1 ? 'Complete & Next →' : 'Finish Curve'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};

export default FullStackSandbox;
