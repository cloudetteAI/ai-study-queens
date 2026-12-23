(function (root) {
  "use strict";

  root.StudyCatalog = root.StudyCatalog || { courses: [] };

  root.StudyCatalog.get = function (courseId) {
    return root.StudyCatalog.courses.filter(function (course) {
      return course.id === courseId;
    })[0] || root.StudyCatalog.courses[0] || null;
  };
})(window);
