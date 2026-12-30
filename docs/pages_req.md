# This document describes the pages of the site

> AI Notes: This document is only writen by humans. And should be considered a reference.
> It is possible that some existing routes are not registered in this document. That is fine.
> Code must follow instruccion in this document for existing routes in this document.

## Pages

### Root
Main page

- path: "/"
- who can access: Everyone, No authentication needed

### Login page
- path: "/login"

### Article Details
- path: "/articles/<article-id>"
- who can access: Everyone, No authentication needed

### User Article List
- path: "/user/<user-id>/articles"
- who can access: article owner or admin, need to be authenticated

### Article edit page
- path: "/user/<user-id>/articles/<article-id>" 
- who can access: article owner or admin, need to be authenticated

### Full Articles List
- path: "/admin/articles"
- who can access: admin

### Palette
- path: "/palette"
- who can access: anyone. There is no link to this page.